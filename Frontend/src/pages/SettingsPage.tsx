import React, { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { StudioLayout } from "@/components/layout/StudioLayout";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/ui/back-button";
import { PLAYBACK_SPEEDS } from "@/config/brand";
import { useAuth } from "@/contexts/AuthContext";
import { useAudioPlayer } from "@/contexts/AudioPlayerContext";
import { NARRATION_STYLES, VOICE_CATALOG } from "@/services/voiceCatalog";
import type { NarrationStyleId } from "@/types";
import { cn } from "@/lib/utils";

export const SettingsPage: React.FC = () => {
  const { preferences, updatePreferences, backendStatus } = useAuth();
  const {
    setSelectedVoiceId,
    setSelectedStyleId,
    setPlaybackSpeed,
  } = useAudioPlayer();

  const [preferredVoice, setPreferredVoice] = useState(
    preferences.preferred_voice
  );
  const [narrationStyle, setNarrationStyle] = useState<NarrationStyleId>(
    preferences.narration_style
  );
  const [speed, setSpeed] = useState(preferences.playback_speed);
  const [autoAdvance, setAutoAdvance] = useState(
    preferences.auto_advance_chapter
  );
  const [resumePosition, setResumePosition] = useState(
    preferences.resume_last_position
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setSavedNotice(null);
    try {
      await updatePreferences({
        preferred_voice: preferredVoice,
        narration_style: narrationStyle,
        playback_speed: speed,
        auto_advance_chapter: autoAdvance,
        resume_last_position: resumePosition,
      });
      setSelectedVoiceId(preferredVoice);
      setSelectedStyleId(narrationStyle);
      setPlaybackSpeed(speed);
      setSavedNotice(
        backendStatus === "online"
          ? "Preferences saved to your account."
          : "Preferences applied for this session. Start the backend to persist across devices."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <StudioLayout>
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="flex items-start gap-4">
          <BackButton fallback="/app" className="mt-1 shrink-0" />
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F8F7FC] tracking-tight">
              Settings
            </h1>
            <p className="text-sm text-[#A6A0B5] mt-2">
              Configure your default narration voice, style, and playback
              behavior.
            </p>
          </div>
        </div>

        {/* Preferred Voice */}
        <section className="rounded-2xl bg-[#100D18] border border-[#292337] p-6 space-y-4">
          <h2 className="font-display text-lg font-medium text-[#F8F7FC]">
            Preferred Voice
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {VOICE_CATALOG.map((voice) => (
              <button
                key={voice.id}
                type="button"
                onClick={() => setPreferredVoice(voice.id)}
                className={cn(
                  "text-left p-4 rounded-xl border transition-colors",
                  preferredVoice === voice.id
                    ? "bg-[#171222] border-[#8B5CF6]/70 text-[#F8F7FC]"
                    : "bg-[#08070D]/60 border-[#292337] text-[#A6A0B5] hover:border-[#3D3452]"
                )}
              >
                <div className="text-sm font-medium">{voice.name}</div>
                <div className="text-xs text-[#716B80] mt-1">
                  {voice.accent} · {voice.tone}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Default Narration Style */}
        <section className="rounded-2xl bg-[#100D18] border border-[#292337] p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-medium text-[#F8F7FC]">
              Default Narration Style
            </h2>
            <p className="text-xs text-[#716B80] mt-1">
              Styles marked as provider-pending map automatically once a
              compatible TTS engine is connected. Context-aware emotional
              narration is planned for a future release.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {NARRATION_STYLES.map((style) => (
              <button
                key={style.id}
                type="button"
                onClick={() => setNarrationStyle(style.id)}
                className={cn(
                  "text-left p-4 rounded-xl border transition-colors",
                  narrationStyle === style.id
                    ? "bg-[#171222] border-[#8B5CF6]/70 text-[#F8F7FC]"
                    : "bg-[#08070D]/60 border-[#292337] text-[#A6A0B5] hover:border-[#3D3452]"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{style.label}</span>
                  <span className="text-[11px] text-[#716B80]">
                    {style.providerSupported ? "Available" : "Pending provider"}
                  </span>
                </div>
                <p className="text-xs text-[#716B80] mt-1 leading-relaxed">
                  {style.description}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Playback Preferences */}
        <section className="rounded-2xl bg-[#100D18] border border-[#292337] p-6 space-y-5">
          <h2 className="font-display text-lg font-medium text-[#F8F7FC]">
            Audio Preferences
          </h2>

          <div>
            <span className="block text-xs font-medium text-[#A6A0B5] mb-2.5">
              Default Playback Speed
            </span>
            <div className="flex flex-wrap gap-2">
              {PLAYBACK_SPEEDS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setSpeed(val)}
                  className={cn(
                    "px-3.5 py-2 rounded-lg border text-xs font-medium tabular-nums transition-colors",
                    speed === val
                      ? "bg-[#8B5CF6] border-[#8B5CF6] text-[#F8F7FC]"
                      : "bg-[#08070D] border-[#292337] text-[#A6A0B5] hover:text-[#F8F7FC]"
                  )}
                >
                  {val}x
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#292337]">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-[#F8F7FC]">
                  Resume from last listening position
                </div>
                <div className="text-xs text-[#716B80]">
                  Restore your chapter timestamp when reopening a book.
                </div>
              </div>
              <input
                type="checkbox"
                checked={resumePosition}
                onChange={(e) => setResumePosition(e.target.checked)}
                className="w-4 h-4 accent-[#8B5CF6]"
              />
            </label>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-[#F8F7FC]">
                  Auto-advance to next chapter
                </div>
                <div className="text-xs text-[#716B80]">
                  Continue seamlessly when a chapter finishes playing.
                </div>
              </div>
              <input
                type="checkbox"
                checked={autoAdvance}
                onChange={(e) => setAutoAdvance(e.target.checked)}
                className="w-4 h-4 accent-[#8B5CF6]"
              />
            </label>
          </div>
        </section>

        {savedNotice && (
          <div className="flex items-center gap-2 rounded-xl bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 px-4 py-3 text-xs text-[#C4B5FD]">
            <Check className="w-4 h-4 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        )}

        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save Preferences</span>
          </Button>
        </div>
      </div>
    </StudioLayout>
  );
};
