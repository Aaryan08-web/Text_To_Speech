import type { NarrationStyleOption, VoiceOption } from "@/types";

export const NARRATION_STYLES: NarrationStyleOption[] = [
  {
    id: "neutral",
    label: "Neutral",
    description: "Balanced, clear pacing suited for uninterrupted long-form reading.",
    providerSupported: true,
  },
  {
    id: "professional",
    label: "Professional",
    description: "Measured articulation tailored for non-fiction and chapter explanations.",
    providerSupported: true,
  },
  {
    id: "emotional",
    label: "Emotional",
    description: "Warm cadence with gentle inflection for reflective passages.",
    providerSupported: false,
  },
  {
    id: "dramatic",
    label: "Storyteller / Dramatic",
    description: "Expressive narrative phrasing for fiction and literary prose.",
    providerSupported: false,
  },
  {
    id: "intense",
    label: "Angry / Intense",
    description: "Heightened emphasis and brisk urgency for dramatic conflict.",
    providerSupported: false,
  },
  {
    id: "sarcastic",
    label: "Rude / Sarcastic",
    description: "Dry, pointed delivery for satirical or sharp dialogue.",
    providerSupported: false,
  },
];

export const VOICE_CATALOG: VoiceOption[] = [
  {
    id: "studio-clara",
    name: "Clara",
    accent: "Neutral English",
    tone: "Warm, articulate alto",
    supportedStyles: ["neutral", "professional", "emotional"],
  },
  {
    id: "studio-julian",
    name: "Julian",
    accent: "British English",
    tone: "Composed editorial baritone",
    supportedStyles: ["neutral", "professional", "dramatic"],
  },
  {
    id: "studio-soren",
    name: "Soren",
    accent: "Nordic English",
    tone: "Calm, crisp mid-range",
    supportedStyles: ["neutral", "professional"],
  },
  {
    id: "studio-mira",
    name: "Mira",
    accent: "American English",
    tone: "Expressive, clear cadence",
    supportedStyles: ["neutral", "emotional", "dramatic"],
  },
];
