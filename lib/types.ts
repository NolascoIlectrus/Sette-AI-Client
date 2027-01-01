/* ------------------------------ Vocabulary ------------------------------ */

export interface VocabularyCard {
  id: string;
  term: string;
  meaning: string;
  tip: string;
  created_at?: number;
}

/** Shape pushed by the server inside RTVIServerMessageFrame `data`. */
export interface VocabularyServerMessage {
  msg: "vocabulary";
  id: string;
  term?: string;
  meaning?: string;
  /** Legacy aliases accepted from older servers. */
  german?: string;
  english?: string;
  tip?: string;
  created_at?: number;
}

export function isVocabularyMessage(data: unknown): data is VocabularyServerMessage {
  if (typeof data !== "object" || data === null) return false;
  const d = data as Record<string, unknown>;
  const hasTerm = typeof d.term === "string" || typeof d.german === "string";
  const hasMeaning =
    typeof d.meaning === "string" || typeof d.english === "string";
  return d.msg === "vocabulary" && hasTerm && hasMeaning;
}

/* ----------------------------- Study profile ---------------------------- */

export type TargetLanguage = "de" | "en" | "es" | "fr";
export type Level = "A1" | "A2" | "B1" | "B2";
export type Pace = "slow" | "relaxed" | "natural";
export type CorrectionStyle = "gentle" | "balanced" | "direct";
export type StudyGoal =
  | "travel"
  | "work"
  | "family"
  | "exam"
  | "fun"
  | "culture"
  | "challenge";

/**
 * The learner's personalization profile. Sent to the bot as `requestData`
 * on connect; the server validates it (see server/profile.py) and builds
 * the tutor prompt from it. Mirrored in localStorage on this device.
 */
export interface StudyProfile {
  targetLanguage: TargetLanguage;
  nativeLanguage: string;
  level: Level;
  pace: Pace;
  correctionStyle: CorrectionStyle;
  dailyGoalMinutes: number;
  topics: string[];
  goal: StudyGoal;
  voice: string;
  learnerName: string;
  /** True once the learner has explicitly chosen mother + target language. */
  onboarded: boolean;
  /** Free-text reason when goal is "other" (from onboarding). */
  goalNote: string;
  /** Main context of use: work | travel | family | daily | online | "". */
  context: string;
  /** Deadline/target moment in the learner's words ("" = none stated). */
  deadline: string;
  /** Chosen specialist tutor agent id ("" = default for the language). */
  agentId: string;
}

export const DEFAULT_STUDY_PROFILE: StudyProfile = {
  targetLanguage: "de",
  nativeLanguage: "English",
  level: "A1",
  pace: "slow",
  correctionStyle: "gentle",
  dailyGoalMinutes: 10,
  topics: ["cafe-food"],
  goal: "fun",
  voice: "Kore",
  learnerName: "",
  onboarded: false,
  goalNote: "",
  context: "",
  deadline: "",
  agentId: "",
};

export const NATIVE_LANGUAGE_OPTIONS = [
  "English",
  "Português",
  "Español",
  "Français",
  "Deutsch",
] as const;

export const TOPIC_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "cafe-food", label: "Café & food" },
  { id: "travel", label: "Travel" },
  { id: "work", label: "Work" },
  { id: "family", label: "Family & home" },
  { id: "shopping", label: "Shopping" },
  { id: "culture-media", label: "Culture & media" },
  { id: "health", label: "Health" },
];

export const VOICE_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "Kore", label: "Kore · warm" },
  { id: "Puck", label: "Puck · friendly" },
  { id: "Charon", label: "Charon · calm" },
  { id: "Fenrir", label: "Fenrir · deep" },
  { id: "Aoede", label: "Aoede · bright" },
];

export const DAILY_GOALS = [5, 10, 15, 20, 30] as const;

export const TARGET_LANGUAGE_NAMES: Record<TargetLanguage, string> = {
  de: "German",
  en: "English",
  es: "Spanish",
  fr: "French",
};

export const TUTOR_NAMES: Record<TargetLanguage, string> = {
  de: "Mia",
  en: "Sarah",
  es: "Lucía",
  fr: "Camille",
};

/* --------------------------- Practice minutes --------------------------- */

function practiceKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `sette-practice-${y}-${m}-${d}`;
}

export function readPracticeTodaySec(): number {
  try {
    const key = practiceKey();
    const raw =
      window.localStorage.getItem(key) ??
      window.localStorage.getItem(key.replace(/^sette-/, "kiez-"));
    return Number(raw ?? 0) || 0;
  } catch {
    return 0;
  }
}

/** Adds seconds to today's total and returns the new total. */
export function addPracticeTodaySec(deltaSec: number): number {
  try {
    const total = readPracticeTodaySec() + Math.max(0, Math.floor(deltaSec));
    window.localStorage.setItem(practiceKey(), String(total));
    return total;
  } catch {
    return readPracticeTodaySec();
  }
}
