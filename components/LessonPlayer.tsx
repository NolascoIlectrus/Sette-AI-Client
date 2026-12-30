"use client";

import { useEffect, useRef, useState } from "react";
import {
  getLessonContent,
  lessonId,
  type Course,
  type View,
} from "../lib/courses";
import {
  IconBell,
  IconBookmark,
  IconCap,
  IconCheck,
  IconChevron,
  IconChevronLeft,
  IconClock,
  IconDots,
  IconMenu,
  IconMic,
  IconPause,
  IconPlay,
  IconX,
} from "./icons";

type Go = (view: View) => void;

const INSTRUCTORS: Record<string, { name: string; role: string }> = {
  "de-a1-cafe": { name: "Mia", role: "Your barista-tutor" },
  "en-a1-everyday": { name: "Sarah", role: "Everyday English tutor" },
  "es-a1-everyday": { name: "Lucía", role: "Spanish tutor" },
  "fr-a1-everyday": { name: "Camille", role: "French tutor" },
};

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export default function LessonPlayer({
  course,
  index,
  go,
  completed,
  onToggleComplete,
}: {
  course: Course;
  index: number;
  go: Go;
  completed: string[];
  onToggleComplete: (id: string) => void;
}) {
  const lesson = course.modules[index];
  const content = getLessonContent(course, index);
  const instructor = INSTRUCTORS[course.id] ?? { name: "Sette", role: "Instructor" };
  const id = lessonId(course.id, index);
  const isCompleted = completed.includes(id);
  const hasVideo = Boolean(content.videoSrc);

  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellDot, setBellDot] = useState(true);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoTime, setVideoTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);

  const duration = content.durationSec;
  const effectiveDuration = hasVideo ? videoDuration || duration : duration;
  const displayTime = hasVideo ? videoTime : elapsed;
  const captionIndex = Math.min(
    content.captions.length - 1,
    Math.floor((displayTime / effectiveDuration) * content.captions.length),
  );
  const progressPct = effectiveDuration
    ? Math.min(100, (displayTime / effectiveDuration) * 100)
    : 0;

  // Reset whenever the lesson changes.
  useEffect(() => {
    setElapsed(0);
    setVideoTime(0);
    setVideoDuration(0);
    setPlaying(false);
    setMenuOpen(false);
  }, [course.id, index]);

  // Simulated playback clock (used until a real videoSrc is attached).
  useEffect(() => {
    if (!playing || hasVideo) return;
    const t = window.setInterval(() => {
      setElapsed((e) => {
        const next = e + 0.25;
        if (next >= duration) {
          setPlaying(false);
          return duration;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(t);
  }, [playing, hasVideo, duration]);

  const togglePlay = () => {
    if (hasVideo) {
      const v = videoRef.current;
      if (!v) return;
      if (v.paused) {
        if (v.ended) v.currentTime = 0;
        void v.play().catch(() => undefined);
      } else {
        v.pause();
      }
      return;
    }
    if (elapsed >= duration) setElapsed(0);
    setPlaying((p) => !p);
  };

  const seek = (clientX: number) => {
    const el = progressRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const t = ratio * effectiveDuration;
    if (hasVideo) {
      if (videoRef.current) videoRef.current.currentTime = t;
      setVideoTime(t);
    } else {
      setElapsed(t);
    }
  };

  const openLesson = (i: number) => {
    setOutlineOpen(false);
    go({ k: "lesson", courseId: course.id, index: i });
  };

  const atEnd = elapsed >= duration;

  return (
    <div className="lesson-page">
      {/* ---------- Lesson header (matches the reference top bar) ---------- */}
      <header className="lesson-header">
        <div className="lesson-crumbs">
          <span className="lesson-brand">
            <IconCap size={22} />
          </span>
          <button onClick={() => go({ k: "home" })}>Home</button>
          <span className="crumb-sep">/</span>
          <button onClick={() => go({ k: "home" })}>Courses</button>
          <span className="crumb-sep">/</span>
          <button onClick={() => go({ k: "course", id: course.id })}>
            {course.title}
          </button>
          <span className="crumb-sep">/</span>
          <span className="crumb-current">{lesson.title}</span>
        </div>

        <div className="lesson-header-actions">
          <button
            className="exit-course-btn"
            onClick={() => go({ k: "course", id: course.id })}
          >
            <IconX size={17} /> Exit Course
          </button>
          <div className="lesson-menu-wrap">
            <button
              className="icon-btn"
              aria-label="Lesson options"
              onClick={() => setMenuOpen((o) => !o)}
            >
              <IconDots size={20} />
            </button>
            {menuOpen && (
              <div className="lesson-menu">
                <button
                  onClick={() => {
                    onToggleComplete(id);
                    setMenuOpen(false);
                  }}
                >
                  <IconCheck size={16} />
                  {isCompleted ? "Mark as not completed" : "Mark lesson complete"}
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    go({ k: "studio" });
                  }}
                >
                  <IconMic size={16} /> Practise in the Live Studio
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    go({ k: "course", id: course.id });
                  }}
                >
                  <IconBookmark size={16} /> Back to course page
                </button>
              </div>
            )}
          </div>
          <button
            className="icon-btn"
            aria-label="Notifications"
            onClick={() => setBellDot(false)}
          >
            <IconBell size={20} />
            {bellDot && <span className="bell-dot" />}
          </button>
          <span className="avatar" title="Learner profile (coming soon)">
            <IconCap size={16} />
          </span>
        </div>
      </header>

      {/* ---------- Player card ---------- */}
      <div className="player-card">
        <div className={`stage art ${course.gradient} ${playing ? "is-playing" : ""}`}>
          {hasVideo ? (
            <>
              <video
                ref={videoRef}
                className="stage-video"
                src={content.videoSrc}
                playsInline
                preload="metadata"
                onClick={togglePlay}
                onLoadedMetadata={(e) =>
                  setVideoDuration(e.currentTarget.duration || duration)
                }
                onTimeUpdate={(e) => setVideoTime(e.currentTarget.currentTime)}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => {
                  setPlaying(false);
                  if (!isCompleted) onToggleComplete(id);
                }}
              />
              {!playing && (
                <button
                  className="big-play-btn"
                  onClick={togglePlay}
                  aria-label="Play lesson"
                >
                  <IconPlay size={34} />
                </button>
              )}
            </>
          ) : (
            <>
              <div className="stage-center">
                <div className="instructor-monogram">{instructor.name[0]}</div>
                <div className="instructor-name">{instructor.name}</div>
                <div className="instructor-role">{instructor.role}</div>
              </div>

              {!playing && (
                <button
                  className="big-play-btn"
                  onClick={togglePlay}
                  aria-label={elapsed > 0 ? "Resume lesson" : "Play lesson"}
                >
                  {atEnd ? <IconPlay size={34} /> : <IconPlay size={34} />}
                </button>
              )}

              <div className="caption-pill" aria-live="polite">
                {content.captions[captionIndex]}
              </div>
            </>
          )}

          {/* Skill pill (the “✓ Clarify concepts” chip in the reference) */}
          <div className={`skill-pill ${isCompleted ? "done" : ""}`}>
            <span className="skill-check">
              <IconCheck size={15} />
            </span>
            {content.skill}
          </div>

          {/* Lesson outline toggle + drawer */}
          <button
            className="outline-toggle"
            onClick={() => setOutlineOpen((o) => !o)}
            aria-label="Toggle lesson outline"
            aria-expanded={outlineOpen}
          >
            <IconMenu size={19} />
          </button>
          {outlineOpen && (
            <div className="outline-drawer">
              <div className="outline-head">
                <strong>{course.title}</strong>
                <button
                  onClick={() => setOutlineOpen(false)}
                  aria-label="Close outline"
                >
                  <IconX size={16} />
                </button>
              </div>
              <ol className="outline-list">
                {course.modules.map((m, i) => {
                  const done = completed.includes(lessonId(course.id, i));
                  const c = getLessonContent(course, i);
                  return (
                    <li key={m.title}>
                      <button
                        className={`outline-item ${i === index ? "active" : ""}`}
                        onClick={() => openLesson(i)}
                      >
                        <span className="outline-index">
                          {done ? <IconCheck size={14} /> : i + 1}
                        </span>
                        <span className="outline-text">
                          <strong>{m.title}</strong>
                          <small>
                            <IconClock size={12} /> {formatTime(c.durationSec)} ·{" "}
                            {c.skill}
                          </small>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </div>

        {/* Voice orb straddling the stage's bottom edge (as in reference) */}
        <button
          className="voice-orb"
          onClick={() => go({ k: "studio" })}
          title="Ask the tutor about this lesson"
          aria-label="Ask the tutor about this lesson in the Live Studio"
        >
          <IconMic size={22} />
        </button>

        {/* Controls */}
        <div className="player-controls">
          <button
            className="control-btn"
            onClick={() => index > 0 && openLesson(index - 1)}
            disabled={index === 0}
            aria-label="Previous lesson"
          >
            <IconChevronLeft size={19} />
          </button>
          <button
            className="control-btn play-toggle"
            onClick={togglePlay}
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? <IconPause size={19} /> : <IconPlay size={19} />}
          </button>
          <button
            className="control-btn"
            onClick={() =>
              index < course.modules.length - 1 && openLesson(index + 1)
            }
            disabled={index >= course.modules.length - 1}
            aria-label="Next lesson"
          >
            <IconChevron size={19} />
          </button>

          <div
            className="progress-track"
            ref={progressRef}
            onClick={(e) => seek(e.clientX)}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={Math.floor(effectiveDuration)}
            aria-valuenow={Math.floor(displayTime)}
            aria-label="Lesson progress"
          >
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <span className="time-label">
            {formatTime(displayTime)} / {formatTime(effectiveDuration)}
          </span>

          <button
            className={`complete-btn ${isCompleted ? "done" : ""}`}
            onClick={() => onToggleComplete(id)}
          >
            <IconCheck size={15} />
            {isCompleted ? "Completed" : "Mark complete"}
          </button>
        </div>
      </div>

      {/* ---------- Under the player ---------- */}
      <div className="lesson-below">
        <div>
          <h2 className="lesson-title">{lesson.title}</h2>
          <p className="lesson-desc">{lesson.desc}</p>
          <p className="lesson-meta">
            Lesson {index + 1} of {course.modules.length} · {course.title} ·{" "}
            {course.level}
            {!hasVideo && " · Preview player — filmed lessons are in production"}
          </p>
        </div>

        <div className="lesson-below-actions">
          <button
            className="btn-primary"
            onClick={() => go({ k: "studio" })}
            disabled={!course.live}
            title={
              course.live
                ? undefined
                : "The tutor for this course is still in training"
            }
          >
            <IconMic size={16} />
            {course.live ? "Practise out loud" : "Tutor in training"}
          </button>
          <button
            className="btn-outline"
            onClick={() =>
              index < course.modules.length - 1
                ? openLesson(index + 1)
                : go({ k: "course", id: course.id })
            }
          >
            {index < course.modules.length - 1
              ? "Next lesson"
              : "Back to course"}
            <IconChevron size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
