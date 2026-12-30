"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RTVIEvent } from "@pipecat-ai/client-js";
import {
  usePipecatClient,
  usePipecatClientTransportState,
  usePipecatConversation,
  useRTVIClientEvent,
} from "@pipecat-ai/client-react";
import AudioVisualizer from "./AudioVisualizer";
import {
  TUTOR_NAMES,
  TARGET_LANGUAGE_NAMES,
  addPracticeTodaySec,
  type StudyProfile,
  type VocabularyCard,
} from "../lib/types";

const OFFER_URL =
  process.env.NEXT_PUBLIC_PIPECAT_OFFER_URL ?? "http://localhost:7860/api/offer";

const CONNECTING_STATES = ["authenticating", "connecting", "connected", "loading"];

const TRY_SAYING_DE = [
  "Ich möchte einen Kaffee, bitte.",
  "Ich verstehe nicht.",
  "Wie sagt man „die Rechnung“ auf Deutsch?",
  "Noch einmal, bitte — langsamer.",
];

const TRY_SAYING_EN = [
  "I'd like a coffee, please.",
  "I don't understand.",
  "How do you say “the bill” in English?",
  "Once more, please — slowly.",
];

function formatClock(totalSec: number): string {
  return `${String(Math.floor(totalSec / 60)).padStart(2, "0")}:${String(totalSec % 60).padStart(2, "0")}`;
}

function partText(part: { text: unknown }): string {
  if (typeof part.text === "string") return part.text;
  const t = part.text as { spoken?: string; unspoken?: string } | null;
  return `${t?.spoken ?? ""}${t?.unspoken ?? ""}`;
}

export default function TutorUI({
  cards,
  profile,
  onPracticeDelta,
}: {
  cards: VocabularyCard[];
  profile: StudyProfile;
  onPracticeDelta: (deltaSec: number) => void;
}) {
  const client = usePipecatClient();
  const transportState = usePipecatClientTransportState();
  const { messages, sendText } = usePipecatConversation();

  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [elapsedSec, setElapsedSec] = useState(0);
  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const elapsedRef = useRef(0);
  const flushedRef = useRef(0);

  const isConnected = transportState === "ready";
  const isConnecting = CONNECTING_STATES.includes(transportState);

  // Vocabulary cards arrive via props: AcademyApp owns the ServerMessage
  // listener so My words / Progress share the same session list.

  useRTVIClientEvent(
    RTVIEvent.Error,
    useCallback((data) => {
      const msg =
        (data as { message?: string; data?: { message?: string } })?.message ??
        (data as { data?: { message?: string } })?.data?.message ??
        "The voice session hit an error — check the server terminal and that GOOGLE_API_KEY is set.";
      setError(msg);
    }, []),
  );

  useEffect(() => {
    const el = transcriptRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // Session timer + daily-goal practice accounting (localStorage, per day).
  useEffect(() => {
    elapsedRef.current = elapsedSec;
  }, [elapsedSec]);

  useEffect(() => {
    if (!isConnected) return;
    flushedRef.current = 0;
    setElapsedSec(0);
    const iv = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(iv);
  }, [isConnected]);

  const flushPractice = useCallback(() => {
    const delta = elapsedRef.current - flushedRef.current;
    if (delta <= 0) return;
    flushedRef.current = elapsedRef.current;
    addPracticeTodaySec(delta);
    onPracticeDelta(delta);
  }, [onPracticeDelta]);

  useEffect(() => {
    if (!isConnected) return;
    const iv = window.setInterval(flushPractice, 15000);
    return () => {
      window.clearInterval(iv);
      flushPractice();
    };
  }, [isConnected, flushPractice]);

  const tutorName = TUTOR_NAMES[profile.targetLanguage];
  const targetName = TARGET_LANGUAGE_NAMES[profile.targetLanguage];
  const trySaying =
    profile.targetLanguage === "en" ? TRY_SAYING_EN : TRY_SAYING_DE;
  const goalReached = elapsedSec >= profile.dailyGoalMinutes * 60;

  if (!client) {
    return (
      <div className="studio-layout">
        <section className="stage">
          <p className="empty">Loading voice…</p>
        </section>
      </div>
    );
  }

  const handleConnect = async () => {
    setError(null);
    try {
      await client.connect({
        webrtcRequestParams: { endpoint: OFFER_URL, requestData: profile },
      });
    } catch (e) {
      setError(
        e instanceof Error
          ? `${e.message} — is the Pipecat server running on http://localhost:7860?`
          : "Could not connect to the Pipecat server.",
      );
    }
  };

  // Text chat: goes through Pipecat's send-text -> LLMMessagesAppendFrame,
  // so the tutor answers by voice and the transcript shows a chat turn.
  const sendChat = async (raw: string) => {
    const text = raw.trim();
    if (!text || !isConnected) return;
    setDraft("");
    setError(null);
    try {
      await sendText(text, { run_immediately: true, audio_response: true });
    } catch (e) {
      setDraft(text);
      setError(
        e instanceof Error
          ? `Could not send that message: ${e.message}`
          : "Could not send that message — is the session still connected?",
      );
    }
  };

  const handleDisconnect = async () => {
    try {
      await client.disconnect();
    } catch {
      /* already disconnected */
    }
  };

  return (
    <div className="studio-layout">
      <section className="stage">
        <header className="masthead">
          <p className="eyebrow">
            Live Studio · {tutorName} · {targetName} {profile.level}
            {profile.learnerName ? ` · for ${profile.learnerName}` : ""}
          </p>
          <h1>
            {profile.targetLanguage === "de" ? (
              <>
                Deutsch sprechen, <em>ohne Angst</em>.
              </>
            ) : (
              <>
                Speaking English, <em>step by step</em>.
              </>
            )}
          </h1>
          <p className="sub">
            {tutorName}, your voice tutor, speaks{" "}
            {profile.pace === "slow"
              ? "slow, simple"
              : profile.pace === "relaxed"
                ? "easy-paced, simple"
                : "natural, clear"}{" "}
            {targetName} and drops in short {profile.nativeLanguage} glosses
            whenever you need them. Every new word lands here as a flashcard —
            silently, mid-conversation.
          </p>
        </header>

        <div className="talk-zone">
          <button
            className="talk-button"
            onClick={isConnected ? handleDisconnect : handleConnect}
            disabled={isConnecting}
          >
            {isConnected
              ? "Stop Talking"
              : isConnecting
                ? "Connecting…"
                : "Start Talking"}
          </button>
          <span className={`status-chip ${isConnected ? "live" : ""}`}>
            {transportState}
          </span>
          {isConnected && (
            <span className={`status-chip ${goalReached ? "live" : ""}`}>
              {goalReached ? "Goal reached · " : ""}
              {formatClock(elapsedSec)} / goal {profile.dailyGoalMinutes} min
            </span>
          )}
        </div>

        <AudioVisualizer />

        <form
          className="chat-composer"
          onSubmit={(e) => {
            e.preventDefault();
            void sendChat(draft);
          }}
        >
          <input
            className="chat-input"
            type="text"
            value={draft}
            maxLength={500}
            disabled={!isConnected}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              isConnected
                ? `Type to ${tutorName} (e.g. “Wie sagt man …?”) — replies come by voice`
                : "Press Start Talking, then type here instead of speaking"
            }
            aria-label={`Type a message to ${tutorName}`}
          />
          <button
            type="submit"
            className="chat-send"
            disabled={!isConnected || !draft.trim()}
          >
            Send
          </button>
        </form>

        {error && (
          <p className="error-box" role="alert">
            {error}
          </p>
        )}

        <div className="try-saying">
          <p className="section-label">Try saying</p>
          <div className="chips">
            {trySaying.map((line) => (
              <button
                key={line}
                type="button"
                className="chip"
                title={
                  isConnected
                    ? "Send this message"
                    : "Tap to draft, then press Start Talking and Send"
                }
                onClick={() => {
                  if (isConnected) {
                    void sendChat(line);
                  } else {
                    setDraft(line);
                  }
                }}
              >
                {line}
              </button>
            ))}
          </div>
          <p className="hint">
            Stuck? Switch to {profile.nativeLanguage} for a word — {tutorName}{" "}
            will gloss it, say it again in {targetName}, and log it as a
            flashcard. That is the point. Adjust any of this anytime in{" "}
            <strong>My Study Plan</strong>.
          </p>
        </div>
      </section>

      <aside className="studio-sidebar">
        <section className="panel transcript-panel">
          <h2 className="section-label">Conversation</h2>
          <div ref={transcriptRef} className="transcript">
            {messages.length === 0 && (
              <p className="empty">
                Press <strong>Start Talking</strong> and allow microphone
                access. {tutorName} will greet you in {targetName}.
              </p>
            )}
            {messages.map((msg, i) => (
              <div key={`${msg.createdAt}-${i}`} className={`turn ${msg.role}`}>
                <span className="who">
                  {msg.role === "user" ? "You" : tutorName}
                </span>
                <p>
                  {msg.parts?.map((part, j) => (
                    <span key={j}>{partText(part)}</span>
                  ))}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="panel vocab-panel">
          <h2 className="section-label">
            New words <span className="count">{cards.length}</span>
          </h2>
          {cards.length === 0 ? (
            <p className="empty">
              Flashcards {tutorName} logs for you will appear here — no interruptions
              to the conversation.
            </p>
          ) : (
            <ul className="cards">
              {cards.map((card) => (
                <li key={card.id} className="flashcard">
                  <span className="german">{card.term}</span>
                  <span className="english">{card.meaning}</span>
                  {card.tip && <span className="tip">{card.tip}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}
