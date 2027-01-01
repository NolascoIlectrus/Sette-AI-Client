import {
  TUTOR_NAMES,
  type StudyProfile,
  type TargetLanguage,
} from "./types";

export interface AgentDef {
  id: string;
  language: TargetLanguage;
  name: string;
  title: string;
  desc: string;
  voice: string;
}

/** Specialist tutor agents per language (mirrors server/tutor_prompt.py). */
export const AGENTS: AgentDef[] = [
  // German
  { id: "mia-cafe", language: "de", name: "Mia", title: "Berlin café barista", desc: "Warm café role-plays — ordering, paying, small talk.", voice: "Kore" },
  { id: "lena-reisen", language: "de", name: "Lena", title: "Travel companion", desc: "Plan trips together: tickets, train times, packing.", voice: "Aoede" },
  { id: "herr-schmidt-business", language: "de", name: "Herr Schmidt", title: "Business tutor", desc: "Polite Sie-form German for work and meetings.", voice: "Charon" },
  // English
  { id: "sarah-market", language: "en", name: "Sarah", title: "Market partner", desc: "Everyday English at a friendly neighbourhood market.", voice: "Kore" },
  { id: "james-business", language: "en", name: "James", title: "Business coach", desc: "Professional introductions, meetings, and workplace talk.", voice: "Charon" },
  { id: "emma-travel", language: "en", name: "Emma", title: "Travel companion", desc: "Trip planning at the airport: transport, bags, first sights.", voice: "Aoede" },
  // Spanish
  { id: "lucia-tapas", language: "es", name: "Lucía", title: "Tapas bar host", desc: "Order drinks and tapas, chat prices and plans.", voice: "Kore" },
  { id: "diego-aventura", language: "es", name: "Diego", title: "Travel buddy", desc: "Plan a day trip from Madrid: tickets, times, destinations.", voice: "Puck" },
  { id: "carmen-business", language: "es", name: "Carmen", title: "Business tutor", desc: "Polite usted-form Spanish for offices and meetings.", voice: "Charon" },
  // French
  { id: "camille-cafe", language: "fr", name: "Camille", title: "Paris café tutor", desc: "Café role-plays — ordering, paying, small talk.", voice: "Kore" },
  { id: "hugo-voyage", language: "fr", name: "Hugo", title: "Travel companion", desc: "Plan day trips from Paris: trains, tickets, packing.", voice: "Puck" },
  { id: "claire-business", language: "fr", name: "Claire", title: "Business tutor", desc: "Polite vous-form French for work and meetings.", voice: "Charon" },
];

export function agentsForLanguage(lang: TargetLanguage): AgentDef[] {
  return AGENTS.filter((a) => a.language === lang);
}

export function defaultAgent(lang: TargetLanguage): AgentDef {
  return AGENTS.find((a) => a.language === lang) ?? AGENTS[0];
}

export function getAgent(
  id: string | undefined,
  lang: TargetLanguage,
): AgentDef | undefined {
  return AGENTS.find((a) => a.id === id && a.language === lang);
}

/** Display name of the learner's chosen tutor (falls back to the default). */
export function getTutorName(profile: StudyProfile): string {
  return (
    getAgent(profile.agentId, profile.targetLanguage)?.name ??
    TUTOR_NAMES[profile.targetLanguage]
  );
}
