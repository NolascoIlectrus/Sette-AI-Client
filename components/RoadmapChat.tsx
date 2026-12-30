"use client";

import { useEffect, useRef, useState } from "react";
import type { StudyProfile } from "../lib/types";
import type { View } from "../lib/courses";
import { IconCheck, IconClock, IconLayers, IconMic, IconRoute } from "./icons";

type Go = (view: View) => void;

interface ChatMsg {
  role: "agent" | "user";
  text: string;
  options?: string[];
}

interface RoadmapPhase {
  title: string;
  weeks_label: string;
  goals: string[];
  topics: string[];
}

export interface RoadmapPlan {
  title: string;
  summary: string;
  course_id: string | null;
  weeks: number;
  weekly_rhythm: string;
  phases: RoadmapPhase[];
  milestones: string[];
  first_steps: string[];
}

interface AgentReply {
  kind: "question" | "roadmap";
  text: string;
  options: string[];
  step: number;
  total_steps: number;
  roadmap: RoadmapPlan | null;
}

const STORAGE_KEY = "sette-roadmap-chat";
const ROADMAP_URL = (
  process.env.NEXT_PUBLIC_PIPECAT_OFFER_URL ?? "http://localhost:7860/api/offer"
).replace(/\/api\/offer$/, "/api/roadmap/chat");

export default function RoadmapChat({
  profile,
  go,
  onRoadmapReady,
  user,
  serverState,
  onSyncRoadmap,
}: {
  profile: StudyProfile;
  go: Go;
  /** Creates (once) a personal course from the roadmap; returns its id. */
  onRoadmapReady?: (roadmap: RoadmapPlan) => string;
  user?: { email: string; name: string } | null;
  serverState?: unknown;
  onSyncRoadmap?: (state: unknown) => void;
}) {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [roadmap, setRoadmap] = useState<RoadmapPlan | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const loadedRef = useRef(false);
  const kickedOffRef = useRef(false);
  const createdForRef = useRef<string | null>(null);

  const fetchAgent = async (history: ChatMsg[]): Promise<AgentReply> => {
    const res = await fetch(ROADMAP_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: history.map((m) => ({ role: m.role, text: m.text })),
        profile,
      }),
    });
    if (!res.ok) {
      let detail = `Coach unavailable (HTTP ${res.status})`;
      try {
        const body = (await res.json()) as { detail?: string };
        if (body.detail) detail = body.detail;
      } catch {
        /* keep default */
      }
      throw new Error(detail);
    }
    return (await res.json()) as AgentReply;
  };

  const appendReply = (reply: AgentReply) => {
    setStep(reply.step);
    if (reply.kind === "roadmap" && reply.roadmap) {
      setRoadmap(reply.roadmap);
      setMessages((prev) => [...prev, { role: "agent", text: reply.text }]);
    } else {
      setMessages((prev) => [
        ...prev,
        { role: "agent", text: reply.text, options: reply.options },
      ]);
    }
  };

  const askAgent = async (history: ChatMsg[]) => {
    setLoading(true);
    setError(null);
    try {
      appendReply(await fetchAgent(history));
    } catch (e) {
      setError(
        e instanceof Error
          ? `${e.message} — is the server running on :7860 with a Gemini key?`
          : "The roadmap coach could not be reached.",
      );
    } finally {
      setLoading(false);
    }
  };

  const sendUser = (raw: string) => {
    const text = raw.trim();
    if (!text || loading) return;
    const history = [...messages, { role: "user" as const, text }];
    setMessages(history);
    setDraft("");
    void askAgent(history);
  };

  // Load a saved conversation, or kick off the interview.
  useEffect(() => {
    let savedCount = 0;
    try {
      const raw =
        window.localStorage.getItem(STORAGE_KEY) ??
        window.localStorage.getItem("kiez-roadmap-chat");
      const saved = (raw ? JSON.parse(raw) : serverState) as {
        messages?: ChatMsg[];
        roadmap?: RoadmapPlan | null;
        step?: number;
        createdId?: string | null;
      } | null;
      if (saved && typeof saved === "object") {
        if (Array.isArray(saved.messages)) {
          savedCount = saved.messages.length;
          setMessages(saved.messages);
        }
        if (saved.roadmap) {
          setRoadmap(saved.roadmap);
          createdForRef.current = `${saved.roadmap.title}|${saved.roadmap.weeks}`;
        }
        if (saved.createdId) setCreatedId(saved.createdId);
        if (typeof saved.step === "number") setStep(saved.step);
      }
    } catch {
      /* fresh start */
    }
    loadedRef.current = true;
    if (savedCount === 0 && !kickedOffRef.current) {
      kickedOffRef.current = true;
      void askAgent([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist (after the initial load, so we never overwrite with empty state).
  useEffect(() => {
    if (!loadedRef.current) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ messages, roadmap, step, createdId }),
      );
    } catch {
      /* ignore */
    }
    if (user && messages.length > 0) {
      onSyncRoadmap?.({ messages, roadmap, step, createdId });
    }
  }, [messages, roadmap, step, createdId, user, onSyncRoadmap]);

  // Auto-create the user's personal course the moment a roadmap lands.
  useEffect(() => {
    if (!roadmap || !onRoadmapReady) return;
    const key = `${roadmap.title}|${roadmap.weeks}`;
    if (createdForRef.current === key) return;
    createdForRef.current = key;
    const id = onRoadmapReady(roadmap);
    if (id) setCreatedId(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roadmap]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  const startOver = () => {
    setMessages([]);
    setRoadmap(null);
    setCreatedId(null);
    createdForRef.current = null;
    setStep(0);
    setDraft("");
    setError(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    void askAgent([]);
  };

  const lastIndex = messages.length - 1;

  return (
    <div className="view-stack">
      <div className="section-head">
        <h2>Roadmap Builder</h2>
        {(roadmap || messages.length > 2) && (
          <button type="button" className="btn-outline" onClick={startOver}>
            Start over
          </button>
        )}
      </div>

      <div className="roadmap-layout">
        <section className="panel-card chat-panel">
          <div className="chat-progress">
            <span>
              {roadmap
                ? "Your roadmap is ready"
                : step > 0
                  ? `Step ${Math.min(step, 6)} of 6`
                  : "Getting started…"}
            </span>
            <div className="step-track" aria-hidden="true">
              <div
                className="step-fill"
                style={{
                  width: `${roadmap ? 100 : Math.min(100, (step / 6) * 100)}%`,
                }}
              />
            </div>
          </div>

          <div className="chat-messages" ref={scrollRef}>
            {messages.map((m, i) => (
              <div key={i} className={`chat-row ${m.role}`}>
                <div className="chat-bubble">{m.text}</div>
                {m.role === "agent" &&
                  !roadmap &&
                  i === lastIndex &&
                  (m.options?.length ?? 0) > 0 && (
                    <div className="chat-options">
                      {m.options!.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          className="chip-toggle"
                          disabled={loading}
                          onClick={() => sendUser(opt)}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            ))}
            {loading && (
              <div className="chat-row agent">
                <div className="chat-bubble typing" aria-label="Coach is typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="error-box chat-error" role="alert">
              <span>{error}</span>
              <button
                type="button"
                className="text-link"
                onClick={() => void askAgent(messages)}
              >
                Retry
              </button>
            </div>
          )}

          <form
            className="chat-composer wide"
            onSubmit={(e) => {
              e.preventDefault();
              sendUser(draft);
            }}
          >
            <input
              className="chat-input"
              type="text"
              value={draft}
              maxLength={500}
              disabled={loading}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type your answer…"
              aria-label="Your answer to the coach"
            />
            <button
              type="submit"
              className="chat-send"
              disabled={loading || !draft.trim()}
            >
              Send
            </button>
          </form>
          <p className="chat-note">
            Coach replies in {profile.nativeLanguage}. Or just say “just make
            the plan” anytime.
          </p>
        </section>

        <aside className="roadmap-aside">
          {roadmap ? (
            <section className="panel-card roadmap-panel">
              <span className="section-label">Your roadmap</span>
              <h3 className="roadmap-title">{roadmap.title}</h3>
              {roadmap.summary && <p className="body-text">{roadmap.summary}</p>}
              <div className="roadmap-meta">
                <span className="meta-chip">
                  <IconLayers size={14} /> {roadmap.weeks}{" "}
                  {roadmap.weeks === 1 ? "week" : "weeks"}
                </span>
                {roadmap.weekly_rhythm && (
                  <span className="meta-chip">
                    <IconClock size={14} /> {roadmap.weekly_rhythm}
                  </span>
                )}
              </div>

              <ol className="phase-list">
                {roadmap.phases.map((phase) => (
                  <li key={phase.title} className="phase-card">
                    <div className="phase-head">
                      <strong>{phase.title}</strong>
                      {phase.weeks_label && (
                        <span className="phase-weeks">{phase.weeks_label}</span>
                      )}
                    </div>
                    <ul className="outcome-list">
                      {phase.goals.map((g) => (
                        <li key={g}>
                          <IconCheck size={16} className="check-icon" />
                          <span>{g}</span>
                        </li>
                      ))}
                    </ul>
                    {phase.topics.length > 0 && (
                      <div className="tag-row phase-topics">
                        {phase.topics.map((t, i) => (
                          <span key={t} className={`tag tag-${i % 3}`}>
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ol>

              {roadmap.milestones.length > 0 && (
                <>
                  <h4 className="panel-subtitle">Milestones</h4>
                  <ul className="outcome-list">
                    {roadmap.milestones.map((m) => (
                      <li key={m}>
                        <IconCheck size={16} className="check-icon" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {roadmap.first_steps.length > 0 && (
                <>
                  <h4 className="panel-subtitle">This week</h4>
                  <ol className="first-steps">
                    {roadmap.first_steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                </>
              )}

              {createdId ? (
                <button
                  type="button"
                  className="btn-primary preview-cta"
                  onClick={() => go({ k: "course", id: createdId })}
                >
                  <IconRoute size={16} /> Open my course
                </button>
              ) : roadmap.course_id ? (
                <button
                  type="button"
                  className="btn-primary preview-cta"
                  onClick={() => go({ k: "course", id: roadmap.course_id! })}
                >
                  <IconMic size={16} /> Open my course
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary preview-cta"
                  onClick={() => go({ k: "studio" })}
                >
                  <IconMic size={16} /> Start in the Live Studio
                </button>
              )}
              {createdId && (
                <p className="rail-note">
                  Your personal course was created from this roadmap — find it
                  in Courses anytime.
                </p>
              )}
            </section>
          ) : (
            <section className="panel-card empty-state">
              <IconRoute size={28} />
              <h3>Your roadmap grows here</h3>
              <p>
                Answer a few questions — what to study, why, your level, how
                much time you have — and Coach will turn it into a phased plan
                with milestones.
              </p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
