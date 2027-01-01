"use client";

import { useState, type ReactNode } from "react";
import {
  NATIVE_LANGUAGE_OPTIONS,
  type Level,
  type StudyGoal,
  type StudyProfile,
  type TargetLanguage,
} from "../lib/types";
import { AGENTS, agentsForLanguage, defaultAgent } from "../lib/agents";
import DeleteAccountModal from "./DeleteAccountModal";
import {
  IconBook,
  IconBriefcase,
  IconChevron,
  IconClock,
  IconHome,
  IconChevronLeft,
  IconDotsHorizontal,
  IconFlag,
  IconGlobe,
  IconInfo,
  IconLandmark,
  IconLaptop,
  IconPlane,
  IconSearch,
  IconSprout,
  IconThumbsUp,
  IconUsers,
} from "./icons";

type GoalKey = StudyGoal | "other";
type StepKey =
  | "mother"
  | "target"
  | "why"
  | "context"
  | "daily"
  | "deadline"
  | "knows"
  | "knowsLevel"
  | "level"
  | "agent";

const CONTEXT_OPTIONS: Array<{ value: string; label: string; icon: ReactNode }> = [
  { value: "work", label: "No trabalho", icon: <IconBriefcase size={26} /> },
  { value: "travel", label: "Em viagens", icon: <IconPlane size={26} /> },
  { value: "family", label: "Com família e amigos", icon: <IconUsers size={26} /> },
  { value: "daily", label: "No dia a dia", icon: <IconHome size={26} /> },
  { value: "online", label: "Online e mídias", icon: <IconLaptop size={26} /> },
];

const TARGETS: Array<{ value: TargetLanguage; label: string; desc: string }> = [
  { value: "de", label: "Deutsch", desc: "Alemão com Mia, no café dela em Berlim" },
  { value: "en", label: "English", desc: "Inglês com Sarah, no mercado do bairro" },
  { value: "es", label: "Español", desc: "Espanhol com Lucía, num bar de tapas em Madri" },
  { value: "fr", label: "Français", desc: "Francês com Camille, num café em Paris" },
];

const OWN_NAME: Record<TargetLanguage, string> = {
  de: "Deutsch",
  en: "English",
  es: "Español",
  fr: "Français",
};

const TARGET_PT: Record<TargetLanguage, string> = {
  de: "alemão",
  en: "inglês",
  es: "espanhol",
  fr: "francês",
};

const GOAL_OPTIONS: Array<{ value: GoalKey; label: string; icon: ReactNode }> = [
  { value: "work", label: "Trabalho", icon: <IconBriefcase size={26} /> },
  { value: "exam", label: "Estudos", icon: <IconBook size={26} /> },
  { value: "travel", label: "Viagem", icon: <IconPlane size={26} /> },
  { value: "culture", label: "Cultura", icon: <IconLandmark size={26} /> },
  { value: "family", label: "Família e comunidade", icon: <IconUsers size={26} /> },
  { value: "challenge", label: "Desafio pessoal", icon: <IconFlag size={26} /> },
  { value: "other", label: "Outra resposta", icon: <IconDotsHorizontal size={26} /> },
];

const GOAL_SUBTITLES: Record<GoalKey, string> = {
  work: "Aprenda o que você precisa para encontrar novas oportunidades de trabalho.",
  exam: "Aprenda no seu ritmo e avance rumo ao seu objetivo de estudos.",
  travel: "Aprenda o que você precisa para viajar com confiança.",
  culture: "Aprenda o que você precisa para mergulhar na cultura local.",
  family: "Aprenda o que você precisa para se conectar com quem você ama.",
  challenge: "Aprenda o que você precisa para provar para si mesmo do que é capaz.",
  fun: "Aprenda no seu ritmo, sem pressão.",
  other: "Aprenda o que você precisa, do seu jeito.",
};

const DAILY_OPTIONS: Array<{ minutes: number; tag: string }> = [
  { minutes: 5, tag: "Ocasional" },
  { minutes: 10, tag: "Regular" },
  { minutes: 15, tag: "Assíduo" },
  { minutes: 25, tag: "Intenso" },
];

const LEVEL_OPTIONS: Array<{ value: Level; label: string }> = [
  { value: "A1", label: "Iniciante A1" },
  { value: "A2", label: "Básico A2" },
  { value: "B1", label: "Intermediário B1" },
  { value: "B2", label: "Intermediário Avançado B2" },
];

const FLAG_STRIPES: Record<TargetLanguage, string[]> = {
  de: ["#151515", "#dd0000", "#ffce00"],
  en: ["#2f5aa6", "#ffffff", "#d33a2c"],
  es: ["#c60b1e", "#ffc400", "#c60b1e"],
  fr: ["#2f5aa6", "#ffffff", "#d33a2c"],
};

const FIRST_LESSON_HINT: Record<TargetLanguage, { A1: string; up: string }> = {
  de: {
    A1: "Peça um café em alemão",
    up: 'Use uma forma de "sein" no passado',
  },
  en: { A1: "Introduce yourself in English", up: "Talk about your plans for the weekend" },
  es: { A1: "Saluda a alguien en español", up: "Cuenta tu fin de semana en pasado" },
  fr: { A1: "Commandez un café en français", up: "Parlez de votre week-end au passé" },
};

const CEFR_LEVELS: Array<{ code: string; label: string; desc: string }> = [
  { code: "A1", label: "Iniciante", desc: "Frases simples do dia a dia e apresentações básicas." },
  { code: "A2", label: "Básico", desc: "Frases frequentes sobre assuntos conhecidos e tarefas rotineiras." },
  { code: "B1", label: "Intermediário", desc: "Entende os pontos principais e lida com situações comuns de viagem." },
  { code: "B2", label: "Intermediário Avançado", desc: "Comunica-se com fluência e espontaneidade em textos claros e detalhados." },
  { code: "C1", label: "Avançado", desc: "Usa a língua com flexibilidade para fins sociais, acadêmicos e profissionais." },
  { code: "C2", label: "Domínio", desc: "Compreende praticamente tudo o que lê ou escuta, com precisão e nuance." },
];

function WizardOption({
  icon,
  title,
  desc,
  right,
  selected,
  disabled,
  onClick,
}: {
  icon?: ReactNode;
  title: string;
  desc?: string;
  right?: string;
  selected?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`wizard-option ${selected ? "selected" : ""}`}
      disabled={disabled}
      onClick={onClick}
      aria-pressed={selected}
    >
      {icon && <span className="wizard-option-icon">{icon}</span>}
      <span className="wizard-option-text">
        <strong>{title}</strong>
        {desc && <span>{desc}</span>}
      </span>
      {right && <span className="wizard-option-right">{right}</span>}
    </button>
  );
}

function Rocket({ target }: { target: TargetLanguage }) {
  const stripes = FLAG_STRIPES[target];
  const vertical = target === "fr";
  return (
    <svg className="wizard-rocket" viewBox="0 0 150 196" role="img" aria-label="Foguete decolando">
      <clipPath id="rocket-window">
        <circle cx="75" cy="76" r="16" />
      </clipPath>
      <path d="M52 128 C38 140 34 158 38 170 L58 158 Z" fill="#2f6cb0" />
      <path d="M98 128 C112 140 116 158 112 170 L92 158 Z" fill="#2f6cb0" />
      <path d="M75 10 C99 40 105 80 99 120 C95 144 87 160 75 168 C63 160 55 144 51 120 C45 80 51 40 75 10 Z" fill="#2b6cb0" />
      <ellipse cx="75" cy="46" rx="20" ry="7" fill="#fbbf24" opacity="0.9" />
      <circle cx="75" cy="76" r="16" fill="#ffffff" />
      <g clipPath="url(#rocket-window)">
        {vertical
          ? stripes.map((c, i) => (
              <rect key={c + i} x={59 + i * 11} y={60} width="11" height="32" fill={c} />
            ))
          : stripes.map((c, i) => (
              <rect key={c + i} x={59} y={60 + i * 11} width="32" height="11" fill={c} />
            ))}
      </g>
      <path d="M66 168 C70 180 72 188 75 194 C78 188 80 180 84 168 C78 173 72 173 66 168 Z" fill="#f59e0b" />
    </svg>
  );
}

/**
 * First-run onboarding (Busuu-style wizard): mother language → language
 * to learn → why → daily goal → current knowledge → know your level? →
 * pick your CEFR level → launch screen. Completing it saves the profile
 * (onboarded: true) and hands the learner to the Roadmap Builder chat,
 * which already knows all of these answers.
 */
export default function OnboardingWizard({
  profile,
  userName,
  onComplete,
  onSignOut,
  onDeleteAccount,
}: {
  profile: StudyProfile;
  userName?: string;
  onComplete: (next: StudyProfile) => void;
  onSignOut?: () => void;
  onDeleteAccount?: () => Promise<boolean>;
}) {
  const [native, setNative] = useState<string | null>(null);
  const [target, setTarget] = useState<TargetLanguage | null>(null);
  const [goalKey, setGoalKey] = useState<GoalKey | null>(null);
  const [goalNote, setGoalNote] = useState("");
  const [daily, setDaily] = useState<number | null>(null);
  const [contextSel, setContextSel] = useState<string | null>(null);
  const [deadlineKey, setDeadlineKey] = useState<"event" | "none" | null>(null);
  const [deadlineNote, setDeadlineNote] = useState("");
  const [knows, setKnows] = useState<"beginner" | "some" | null>(null);
  const [knowsLevel, setKnowsLevel] = useState<"know" | "help" | null>(null);
  const [level, setLevel] = useState<Level | null>(null);
  const [agentSel, setAgentSel] = useState<string | null>(null);
  const [showCefr, setShowCefr] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [done, setDone] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);

  const steps: StepKey[] = [
    "mother",
    "target",
    "why",
    "context",
    "daily",
    "deadline",
    "knows",
    "knowsLevel",
    ...(knowsLevel === "know" ? (["level"] as StepKey[]) : []),
    "agent",
  ];
  const step = steps[Math.min(stepIdx, steps.length - 1)];
  const progress = done ? 100 : ((stepIdx + 1) / steps.length) * 100;
  const targetPt = target ? TARGET_PT[target] : "alemão";
  const firstName = (userName || profile.learnerName || "").split(" ")[0];

  const canContinue =
    step === "mother"
      ? !!native
      : step === "target"
        ? !!target
        : step === "why"
          ? !!goalKey && (goalKey !== "other" || goalNote.trim().length > 0)
          : step === "context"
            ? !!contextSel
            : step === "daily"
              ? !!daily
              : step === "deadline"
                ? !!deadlineKey &&
                  (deadlineKey === "none" || deadlineNote.trim().length > 0)
                : step === "knows"
              ? !!knows
              : step === "knowsLevel"
                ? !!knowsLevel
                : step === "agent"
                  ? !!agentSel
                  : !!level;

  const finish = () => {
    if (!native || !target || !goalKey || !daily) return;
    const finalLevel: Level =
      level ?? (knows === "some" && knowsLevel === "help" ? "A2" : "A1");
    onComplete({
      ...profile,
      nativeLanguage: native,
      targetLanguage: target,
      goal: goalKey === "other" ? "fun" : goalKey,
      goalNote: goalKey === "other" ? goalNote.trim() : "",
      dailyGoalMinutes: daily,
      level: finalLevel,
      context: contextSel || "",
      deadline: deadlineKey === "event" ? deadlineNote.trim() : "",
      agentId: agentSel || defaultAgent(target).id,
      voice:
        AGENTS.find((a) => a.id === agentSel)?.voice ?? profile.voice,
      onboarded: true,
    });
  };

  const next = () => {
    if (stepIdx >= steps.length - 1) {
      setDone(true);
    } else {
      setStepIdx((i) => i + 1);
    }
  };

  const titles: Record<StepKey, ReactNode> = {
    mother: "Qual é a sua língua materna?",
    target: "O que você quer aprender?",
    why: (
      <>
        Oi{firstName ? <>, <span className="hl">{firstName}</span></> : ""}, por
        que você está aprendendo {targetPt}?
      </>
    ),
    daily: "Defina uma meta diária de estudo",
    context: `Onde você mais vai usar ${targetPt}?`,
    deadline: "Você tem um prazo ou objetivo específico?",
    knows: `O quanto você sabe de ${targetPt}?`,
    knowsLevel: "Você já sabe o seu nível?",
    level: "Selecione seu nível",
    agent: "Escolha seu tutor",
  };

  const subtitles: Record<StepKey, string> = {
    mother:
      "Seu tutor explicará palavras novas nela quando você travar — rapidamente, no meio da conversa.",
    target:
      "Escolha o idioma do seu tutor no Live Studio. Você pode mudar depois no Meu Plano de Estudos.",
    why: "Ajude-nos a personalizar sua experiência de aprendizagem.",
    daily: `Crie um hábito de estudo para melhorar seu ${targetPt}.`,
    context:
      "Isso ajuda o Coach a montar situações reais no seu plano — não exercícios genéricos.",
    deadline:
      "Uma viagem, um exame, um novo trabalho — ou nenhuma pressa. Se houver um prazo, contamos para trás a partir dele.",
    knows: goalKey
      ? GOAL_SUBTITLES[goalKey]
      : "Aprenda no seu ritmo, sem pressão.",
    knowsLevel: "Se não, podemos ajudar você a descobrir",
    level: "Nós encontraremos as lições certas para você",
    agent:
      "Cada idioma tem tutores com estilos diferentes. Você pode trocar quando quiser no Meu Plano de Estudos.",
  };

  const continueLabel =
    step === "daily"
      ? "Fixar meta diária"
      : stepIdx >= steps.length - 1
        ? "Continuar"
        : "Continuar";

  return (
    <div className="onboarding-page">
      <div className="onboarding-top">
        {!done && stepIdx > 0 && (
          <button
            type="button"
            className="onboarding-back"
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            aria-label="Voltar"
          >
            <IconChevronLeft size={22} />
          </button>
        )}
        <div className="onboarding-progressbar" aria-hidden="true">
          <div
            className="onboarding-progressbar-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {done ? (
        <main className="onboarding-main onboarding-done">
          <Rocket target={target ?? "de"} />
          <h1 className="onboarding-title">Bora aprender!</h1>
          <p className="onboarding-sub">
            {target
              ? (level ?? "A1") === "A1"
                ? FIRST_LESSON_HINT[target].A1
                : FIRST_LESSON_HINT[target].up
              : ""}
          </p>
        </main>
      ) : (
        <main className="onboarding-main">
          <h1 className="onboarding-title">{titles[step]}</h1>
          <p className="onboarding-sub">{subtitles[step]}</p>

          {step === "mother" && (
            <div className="onboarding-options one-col">
              {NATIVE_LANGUAGE_OPTIONS.map((lang) => (
                <WizardOption
                  key={lang}
                  title={lang}
                  selected={native === lang}
                  onClick={() => setNative(lang)}
                />
              ))}
            </div>
          )}

          {step === "target" && (
            <div className="onboarding-options two-col">
              {TARGETS.map((o) => {
                const isOwn = native === OWN_NAME[o.value];
                return (
                  <WizardOption
                    key={o.value}
                    icon={<IconGlobe size={26} />}
                    title={o.label}
                    desc={isOwn ? "Sua língua materna" : o.desc}
                    selected={target === o.value}
                    disabled={isOwn}
                    onClick={() => {
                      setTarget(o.value);
                      setAgentSel(null);
                    }}
                  />
                );
              })}
            </div>
          )}

          {step === "why" && (
            <>
              <div className="onboarding-options two-col">
                {GOAL_OPTIONS.map((o) => (
                  <WizardOption
                    key={o.value}
                    icon={o.icon}
                    title={o.label}
                    selected={goalKey === o.value}
                    onClick={() => setGoalKey(o.value)}
                  />
                ))}
              </div>
              {goalKey === "other" && (
                <input
                  className="plan-input onboarding-other-input"
                  type="text"
                  maxLength={120}
                  placeholder="Conta pra gente: por que você quer aprender?"
                  value={goalNote}
                  onChange={(e) => setGoalNote(e.target.value)}
                  aria-label="Sua resposta"
                />
              )}
            </>
          )}

          {step === "context" && (
            <div className="onboarding-options two-col">
              {CONTEXT_OPTIONS.map((o) => (
                <WizardOption
                  key={o.value}
                  icon={o.icon}
                  title={o.label}
                  selected={contextSel === o.value}
                  onClick={() => setContextSel(o.value)}
                />
              ))}
            </div>
          )}

          {step === "daily" && (
            <div className="onboarding-options one-col">
              {DAILY_OPTIONS.map((o) => (
                <WizardOption
                  key={o.minutes}
                  title={`${o.minutes} minutos por dia`}
                  right={o.tag}
                  selected={daily === o.minutes}
                  onClick={() => setDaily(o.minutes)}
                />
              ))}
            </div>
          )}

          {step === "deadline" && (
            <>
              <div className="onboarding-options one-col">
                <WizardOption
                  icon={<IconFlag size={26} />}
                  title="Sim, tenho um prazo"
                  desc="Uma viagem, exame ou evento numa data"
                  selected={deadlineKey === "event"}
                  onClick={() => setDeadlineKey("event")}
                />
                <WizardOption
                  icon={<IconClock size={26} />}
                  title="Não, sem prazo definido"
                  desc="No meu ritmo"
                  selected={deadlineKey === "none"}
                  onClick={() => setDeadlineKey("none")}
                />
              </div>
              {deadlineKey === "event" && (
                <input
                  className="plan-input onboarding-other-input"
                  type="text"
                  maxLength={120}
                  placeholder="Conta pra gente: quando e para quê? (ex.: viagem para Berlim em março)"
                  value={deadlineNote}
                  onChange={(e) => setDeadlineNote(e.target.value)}
                  aria-label="Seu prazo"
                />
              )}
            </>
          )}

          {step === "knows" && (
            <div className="onboarding-options one-col">
              <WizardOption
                icon={<IconFlag size={26} />}
                title="Sou completamente iniciante"
                desc="Comece do zero"
                selected={knows === "beginner"}
                onClick={() => setKnows("beginner")}
              />
              <WizardOption
                icon={<IconLaptop size={26} />}
                title={`Sei um pouco de ${targetPt}`}
                desc="Descubra seu nível"
                selected={knows === "some"}
                onClick={() => setKnows("some")}
              />
            </div>
          )}

          {step === "knowsLevel" && (
            <div className="onboarding-options one-col">
              <WizardOption
                icon={<IconThumbsUp size={26} />}
                title="Eu sei meu nível"
                desc="Selecione o seu nível"
                selected={knowsLevel === "know"}
                onClick={() => setKnowsLevel("know")}
              />
              <WizardOption
                icon={<IconSearch size={26} />}
                title="Preciso de ajuda para descobrir meu nível"
                desc="Responda a algumas perguntas e descubra o seu nível"
                selected={knowsLevel === "help"}
                onClick={() => setKnowsLevel("help")}
              />
            </div>
          )}

          {step === "agent" && (
            <div className="onboarding-options one-col">
              {agentsForLanguage(target ?? profile.targetLanguage).map((a) => (
                <WizardOption
                  key={a.id}
                  icon={<span className="agent-initial">{a.name[0]}</span>}
                  title={`${a.name} · ${a.title}`}
                  desc={a.desc}
                  selected={agentSel === a.id}
                  onClick={() => setAgentSel(a.id)}
                />
              ))}
            </div>
          )}

          {step === "level" && (
            <div className="onboarding-options one-col">
              <button
                type="button"
                className="wizard-option cefr-info-row"
                onClick={() => setShowCefr(true)}
              >
                <span className="wizard-option-icon">
                  <IconInfo size={24} />
                </span>
                <span className="wizard-option-text">
                  <strong>O que são níveis QECR</strong>
                </span>
                <IconChevronLeft size={20} className="cefr-chevron" />
              </button>
              {LEVEL_OPTIONS.map((o) => (
                <WizardOption
                  key={o.value}
                  icon={<IconSprout size={26} />}
                  title={o.label}
                  selected={level === o.value}
                  onClick={() => setLevel(o.value)}
                />
              ))}
            </div>
          )}
        </main>
      )}

      {!done && (onSignOut || onDeleteAccount) && (
        <div className="onboarding-account-actions">
          {onSignOut && (
            <button
              type="button"
              className="onboarding-account-btn"
              onClick={onSignOut}
            >
              Sair da conta
            </button>
          )}
          {onDeleteAccount && (
            <button
              type="button"
              className="onboarding-account-btn danger"
              onClick={() => setShowDelete(true)}
            >
              Eliminar conta
            </button>
          )}
        </div>
      )}

      <footer className="onboarding-footer">
        {done ? (
          <>
            <span />
            <button type="button" className="onboarding-continue" onClick={finish}>
              Começar lição
            </button>
          </>
        ) : (
          <>
            <span className="onboarding-step-label">
              Passo {stepIdx + 1} de {steps.length}
            </span>
            <button
              type="button"
              className="onboarding-continue"
              disabled={!canContinue}
              onClick={next}
            >
              {continueLabel}
            </button>
          </>
        )}
      </footer>

      {showDelete && (
        <DeleteAccountModal
          onClose={() => setShowDelete(false)}
          onDeleteAccount={onDeleteAccount}
        />
      )}

      {showCefr && (
        <div className="modal-backdrop" onClick={() => setShowCefr(false)}>
          <div
            className="cefr-card"
            role="dialog"
            aria-modal="true"
            aria-label="Níveis do QECR"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cefr-head">
              <button
                type="button"
                className="cefr-back"
                onClick={() => setShowCefr(false)}
                aria-label="Voltar"
              >
                <IconChevronLeft size={24} />
              </button>
              <h2>Níveis do QECR</h2>
              <span className="cefr-head-spacer" />
            </div>
            <div className="cefr-body">
              <p>
                No Sette, todos os cursos seguem um padrão internacional
                chamado “Quadro Europeu Comum de Referência para Línguas”
                (QECR).
              </p>
              <p>
                Isso significa que tudo que você aprende é apropriado para o
                seu nível atual e está de acordo com as expectativas de
                empregadores e instituições de ensino.
              </p>
              <p>
                O QECR descreve a competência linguística em seis níveis de
                referência, de A1 para iniciantes a C2 para quem domina um
                idioma.
              </p>
              <div className="cefr-scale" aria-hidden="true">
                <span>A1</span>
                <span>A2</span>
                <span>B1</span>
                <span>B2</span>
                <span>C1</span>
                <span>C2</span>
              </div>
              <ul className="cefr-list">
                {CEFR_LEVELS.map((l) => (
                  <li key={l.code}>
                    <strong>
                      {l.code} · {l.label}
                    </strong>
                    <span>{l.desc}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
