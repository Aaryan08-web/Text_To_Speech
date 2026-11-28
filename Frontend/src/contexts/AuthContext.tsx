import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiClient, ApiError } from "@/services/api";
import type { User, UserPreferences } from "@/types";

export type BackendStatus = "checking" | "online" | "offline";

interface AuthContextValue {
  user: User | null;
  preferences: UserPreferences;
  isLoading: boolean;
  backendStatus: BackendStatus;
  ttsConfigured: boolean;
  refreshSession: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  signupWithEmail: (
    name: string,
    email: string,
    password: string
  ) => Promise<void>;
  startGoogleLogin: () => Promise<void>;
  logout: () => Promise<void>;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  preferred_voice: "studio-clara",
  narration_style: "neutral",
  playback_speed: 1,
  auto_advance_chapter: true,
  resume_last_position: true,
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [preferences, setPreferences] =
    useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>("checking");
  const [ttsConfigured, setTtsConfigured] = useState<boolean>(false);

  const refreshSession = useCallback(async () => {
    setIsLoading(true);
    try {
      const health = await apiClient.healthCheck();
      setBackendStatus("online");
      setTtsConfigured(Boolean(health.tts_configured));

      try {
        const currentUser = await apiClient.getMe();
        setUser(currentUser);
        try {
          const prefs = await apiClient.getPreferences();
          setPreferences(prefs);
        } catch {
          // Keep default preferences if none saved yet
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          setUser(null);
        }
      }
    } catch {
      setBackendStatus("offline");
      setUser(null);
      setTtsConfigured(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const loggedInUser = await apiClient.login({ email, password });
      setUser(loggedInUser);
      setBackendStatus("online");
      try {
        const prefs = await apiClient.getPreferences();
        setPreferences(prefs);
      } catch {
        // ignore
      }
    },
    []
  );

  const signupWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const createdUser = await apiClient.signup({ name, email, password });
      setUser(createdUser);
      setBackendStatus("online");
    },
    []
  );

  const startGoogleLogin = useCallback(async () => {
    const health = await apiClient.healthCheck();
    setBackendStatus("online");
    setTtsConfigured(Boolean(health.tts_configured));
    window.location.assign(apiClient.getGoogleOAuthStartUrl());
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.logout();
    } catch {
      // clear client session state even if offline
    } finally {
      setUser(null);
    }
  }, []);

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      const next = { ...preferences, ...patch };
      setPreferences(next);
      if (backendStatus === "online" && user) {
        const saved = await apiClient.updatePreferences(patch);
        setPreferences(saved);
      }
    },
    [backendStatus, preferences, user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        preferences,
        isLoading,
        backendStatus,
        ttsConfigured,
        refreshSession,
        loginWithEmail,
        signupWithEmail,
        startGoogleLogin,
        logout,
        updatePreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
