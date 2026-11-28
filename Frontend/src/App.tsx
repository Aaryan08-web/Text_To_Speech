import { BrowserRouter } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "@/contexts/AuthContext";
import { AudioPlayerProvider } from "@/contexts/AudioPlayerContext";
import { AppRoutes } from "@/routes/AppRoutes";

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <AudioPlayerProvider>
            <AppRoutes />
          </AudioPlayerProvider>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
