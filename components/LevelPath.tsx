"use client";

import type { LevelPathEntry } from "../lib/levels";
import { IconCheck, IconLock } from "./icons";

const LEAF_COUNTS = [2, 4, 5, 6];
const LEAVES: Array<{ x: number; y: number; a: number; c: string }> = [
  { x: 19, y: 16, a: -38, c: "#57c785" },
  { x: 37, y: 16, a: 38, c: "#3fae6a" },
  { x: 17, y: 24, a: -16, c: "#3fae6a" },
  { x: 39, y: 24, a: 16, c: "#57c785" },
  { x: 28, y: 9, a: -84, c: "#66d69a" },
  { x: 21, y: 10, a: -58, c: "#3fae6a" },
];

/** Potted plant that grows with the level (more leaves per CEFR stage). */
function LevelPlant({ stage, muted }: { stage: number; muted?: boolean }) {
  const leaves = LEAVES.slice(0, LEAF_COUNTS[stage] ?? 2);
  return (
    <svg
      viewBox="0 0 56 56"
      className={`level-plant${muted ? " muted" : ""}`}
      aria-hidden="true"
    >
      <path
        d="M28 36c0-6 0-12 0-18"
        fill="none"
        stroke="#3fae6a"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {leaves.map((l, i) => (
        <ellipse
          key={i}
          cx={l.x}
          cy={l.y}
          rx="7"
          ry="3.4"
          fill={l.c}
          transform={`rotate(${l.a} ${l.x} ${l.y})`}
        />
      ))}
      <rect x="17" y="33" width="22" height="4" rx="1.6" fill="#e8944a" />
      <path d="M19.5 37h17l-1.8 11a2 2 0 0 1-2 1.6H23.3a2 2 0 0 1-2-1.6Z" fill="#f2b26b" />
    </svg>
  );
}

export default function LevelPath({
  entries,
  onSelectLevel,
  onLockedLevel,
}: {
  entries: LevelPathEntry[];
  onSelectLevel: (entry: LevelPathEntry) => void;
  onLockedLevel: (entry: LevelPathEntry) => void;
}) {
  return (
    <section className="panel-card level-path-card">
      <div className="section-head">
        <h2>Your learning path</h2>
        <p className="rail-note">
          Finish every lesson in a level to unlock the next.
        </p>
      </div>

      <div className="level-path-list">
        {entries.map((e, i) => {
          const open = () => {
            if (e.unlocked) onSelectLevel(e);
            else onLockedLevel(e);
          };
          return (
            <div
              key={e.level}
              className={`level-row status-${e.status}${e.placement ? " placement" : ""}${e.empty ? " empty" : ""}`}
            >
              <div className="level-node-col">
                <button
                  type="button"
                  className="level-node"
                  onClick={open}
                  aria-label={`${e.name}: ${e.status}`}
                >
                  <LevelPlant
                    stage={i}
                    muted={e.status === "locked" || e.placement}
                  />
                  {e.status === "complete" && !e.placement && (
                    <span className="level-badge done" aria-hidden="true">
                      <IconCheck size={13} />
                    </span>
                  )}
                  {e.status === "locked" && (
                    <span className="level-badge lock" aria-hidden="true">
                      <IconLock size={12} />
                    </span>
                  )}
                </button>
                {i < entries.length - 1 && <span className="level-connector" />}
              </div>

              <div className="level-info">
                <h3>{e.name}</h3>
                <p className="level-sub">
                  {e.empty ? (
                    "Coming soon"
                  ) : (
                    <>
                      {e.moduleCount} modules
                      {e.placement
                        ? " · Starting point"
                        : ` · ${e.done}/${e.moduleCount} lessons`}
                      {e.status === "locked" ? " · Locked" : ""}
                    </>
                  )}
                </p>
                {!e.empty && (
                  <div
                    className="level-progress"
                    role="progressbar"
                    aria-valuenow={e.pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${e.name} progress`}
                  >
                    <span style={{ width: `${e.pct}%` }} />
                  </div>
                )}
              </div>

              <button
                type="button"
                className={`level-open status-${e.status}`}
                onClick={open}
              >
                {e.status === "locked"
                  ? "Locked"
                  : e.status === "complete"
                    ? "Review"
                    : e.pct > 0
                      ? "Continue"
                      : "Start"}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
