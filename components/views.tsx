"use client";

import { useEffect, useState } from "react";

import {
  COURSES,
  STORIES,
  formatDuration,
  getCourse,
  lessonId,
  type Course,
  type CourseCategory,
  type View,
} from "../lib/courses";
import {
  DAILY_GOALS,
  DEFAULT_STUDY_PROFILE,
  NATIVE_LANGUAGE_OPTIONS,
  TARGET_LANGUAGE_NAMES,
  TOPIC_OPTIONS,
  TUTOR_NAMES,
  VOICE_OPTIONS,
  type CorrectionStyle,
  type Level,
  type Pace,
  type StudyGoal,
  type StudyProfile,
  type TargetLanguage,
  type VocabularyCard,
} from "../lib/types";
import {
  AGENTS,
  agentsForLanguage,
  defaultAgent,
  getTutorName,
} from "../lib/agents";
import DeleteAccountModal from "./DeleteAccountModal";
import LevelPath from "./LevelPath";
import type { LevelPathEntry } from "../lib/levels";
import {
  IconBook,
  IconBookmark,
  IconCap,
  IconChart,
  IconCheck,
  IconClock,
  IconFlag,
  IconLayers,
  IconLock,
  IconMic,
  IconPlay,
  IconRoute,
  IconSparkle,
  IconUsers,
} from "./icons";

type Go = (view: View) => void;

const CATEGORIES: Array<"All" | CourseCategory> = ["All", "Languages"];

export function categoryIcon(category: CourseCategory) {
  return category === "Languages" ? <IconBook size={16} /> : <IconSparkle size={16} />;
}

/* ------------------------------- Home ------------------------------- */

export function HomeView({
  go,
  category,
  setCategory,
  enrolled,
  profile,
  courses,
  levelPath,
  lockedCourseIds,
  onLockedCourse,
  onLockedLevel,
}: {
  go: Go;
  category: "All" | CourseCategory;
  setCategory: (c: "All" | CourseCategory) => void;
  enrolled: string[];
  profile: StudyProfile;
  courses: Course[];
  levelPath: LevelPathEntry[];
  lockedCourseIds: string[];
  onLockedCourse: (course: Course) => void;
  onLockedLevel: (entry: LevelPathEntry) => void;
}) {
  const featured = getCourse(
    {
      de: "de-a1-cafe",
      en: "en-a1-everyday",
      es: "es-a1-everyday",
      fr: "fr-a1-everyday",
    }[profile.targetLanguage],
  );
  const tutorName = getTutorName(profile);
  const filtered =
    category === "All" ? courses : courses.filter((c) => c.category === category);

  return (
    <div className="view-stack">
      <section className={`hero art ${featured.gradient}`}>
        <div className="hero-content">
          <span className="hero-badge">
            <IconBook size={14} /> {featured.badge}
          </span>
          <h1>{featured.title}</h1>
          <p>{featured.subtitle}</p>
          <div className="hero-actions">
            <button className="btn-white" onClick={() => go({ k: "studio" })}>
              <IconMic size={17} /> Start speaking
            </button>
            <button
              className="btn-ghost-light"
              onClick={() => go({ k: "course", id: featured.id })}
            >
              View course
            </button>
          </div>
        </div>
      </section>

      <LevelPath
        entries={levelPath}
        onSelectLevel={(entry) => {
          const first = entry.courses[0];
          if (first) go({ k: "course", id: first.id });
          else
            document
              .getElementById("courses")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
        onLockedLevel={onLockedLevel}
      />

      <section id="courses">
        <div className="section-head">
          <h2>Courses</h2>
          <div className="filter-pills">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                className={`pill ${category === c ? "active" : ""}`}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="course-grid">
          {filtered.map((course) => (
            <article
              key={course.id}
              className={`course-card${lockedCourseIds.includes(course.id) ? " locked" : ""}`}
              onClick={() =>
                lockedCourseIds.includes(course.id)
                  ? onLockedCourse(course)
                  : go({ k: "course", id: course.id })
              }
            >
              <div className={`course-thumb art ${course.gradient}`}>
                <span className="hero-badge small">
                  <IconBook size={12} /> {course.badge}
                </span>
                {course.live && <span className="live-chip">Live voice tutor</span>}
              </div>
              <div className="course-body">
                <div className="tag-row">
                  {course.tags.map((t, i) => (
                    <span key={t} className={`tag tag-${i % 3}`}>
                      {t}
                    </span>
                  ))}
                </div>
                <h3>{course.title}</h3>
                <p className="course-sub">{course.subtitle}</p>
                <div className="course-meta">
                  <span>
                    <IconLayers size={14} /> {course.lessons} lessons
                  </span>
                  <span>
                    <IconClock size={14} /> {formatDuration(course.minutes)}
                  </span>
                  <span>{course.level}</span>
                </div>
                <div className="course-foot">
                  <span className="mentor">{course.mentor}</span>
                  <span className="foot-chips">
                    {course.id.startsWith("mine-") && (
                      <span className="mine-chip">My roadmap</span>
                    )}
                    {course.id === featured.id && (
                      <span className="target-chip">Your target</span>
                    )}
                    {lockedCourseIds.includes(course.id) && (
                      <span className="locked-chip">
                        <IconLock size={12} /> Locked
                      </span>
                    )}
                    {enrolled.includes(course.id) && (
                      <span className="enrolled-chip">
                        <IconCheck size={13} /> Enrolled
                      </span>
                    )}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="stories" className="stories-section">
        <div className="section-head">
          <h2>Learner stories</h2>
        </div>
        <div className="stories-grid">
          {STORIES.map((s) => (
            <figure key={s.name} className="story-card">
              <blockquote>“{s.quote}”</blockquote>
              <figcaption>
                <strong>{s.name}</strong>
                <span>{s.detail}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className={`cta-strip art ${featured.gradient}`}>
        <div className="cta-content">
          <h2>Practice out loud, from minute one.</h2>
          <p>
            No placement test, no grammar lecture. Talk to {tutorName} in your
            personalized Live Studio and every new word becomes a flashcard on
            its own.
          </p>
          <button className="btn-white" onClick={() => go({ k: "studio" })}>
            <IconMic size={17} /> Open the Live Studio
          </button>
        </div>
      </section>
    </div>
  );
}

/* ------------------------------ Course ------------------------------ */

export function CourseView({
  course,
  enrolled,
  completed = [],
  onToggleEnroll,
  onOpenLesson,
  go,
  locked = false,
  lockedLevelName,
  lockedPrevName,
  onLocked,
  onLockedLesson,
}: {
  course: Course;
  enrolled: boolean;
  completed?: string[];
  onToggleEnroll: (id: string) => void;
  onOpenLesson: (courseId: string, index: number) => void;
  go: Go;
  locked?: boolean;
  lockedLevelName?: string;
  lockedPrevName?: string;
  onLocked?: () => void;
  onLockedLesson?: (lessonTitle: string, prevTitle: string) => void;
}) {
  // Sequential curriculum: a lesson opens only once every previous one
  // is complete (completed lessons stay open for review).
  const doneSet = new Set(completed);
  const totalLessons = course.modules.length;
  const isDone = (i: number) => doneSet.has(lessonId(course.id, i));
  const doneCount = course.modules.filter((_, i) => isDone(i)).length;
  const pct = totalLessons ? Math.round((doneCount / totalLessons) * 100) : 0;
  const allDone = totalLessons > 0 && doneCount >= totalLessons;
  const currentIdx = course.modules.findIndex((_, i) => !isDone(i));
  const isSeqLocked = (i: number) =>
    !locked &&
    !isDone(i) &&
    course.modules.slice(0, i).some((_, j) => !isDone(j));
  const prevIncompleteTitle = (i: number) => {
    const j = course.modules.findIndex((_, k) => k < i && !isDone(k));
    return j >= 0
      ? course.modules[j].title
      : (course.modules[Math.max(0, i - 1)]?.title ?? "the previous lesson");
  };
  return (
    <div className="view-stack">
      <section className={`hero art ${course.gradient}`}>
        <div className="hero-content">
          <span className="hero-badge">
            <IconBook size={14} /> {course.badge}
          </span>
          <h1>{course.title}</h1>
          <p>{course.subtitle}</p>
        </div>
      </section>

      {locked && (
        <div className="panel-card level-lock-banner">
          <span className="level-lock-icon" aria-hidden="true">
            <IconLock size={20} />
          </span>
          <div>
            <strong>{lockedLevelName ?? "This level"} is locked</strong>
            <p>
              Complete {lockedPrevName ?? "the previous level"} first —
              every lesson in it must be finished before this level
              unlocks.
            </p>
          </div>
        </div>
      )}

      <div className="course-layout">
        <section className="panel-card">
          <div className="tag-row">
            {course.tags.map((t, i) => (
              <span key={t} className={`tag tag-${i % 3}`}>
                {t}
              </span>
            ))}
          </div>
          <h2 className="panel-title">Overview</h2>
          <p className="body-text">{course.overview}</p>

          <h3 className="panel-subtitle">What you&apos;ll learn</h3>
          <ul className="outcome-list">
            {course.outcomes.map((o) => (
              <li key={o}>
                <IconCheck size={17} className="check-icon" /> <span>{o}</span>
              </li>
            ))}
          </ul>

          <div className="curriculum-head">
            <h3 className="panel-subtitle">Curriculum</h3>
            <span className="level-pill">
              <IconRoute size={13} /> {course.level}
            </span>
          </div>

          <div className="course-progress">
            <div
              className="course-progress-track"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Course progress"
            >
              <span style={{ width: `${pct}%` }} />
            </div>
            <span className="course-progress-pct">{pct}%</span>
          </div>

          <ol className="module-list module-path">
            {course.modules.map((m, i) => {
              const done = isDone(i);
              const seqLocked = isSeqLocked(i);
              const current = i === currentIdx;
              return (
                <li
                  key={m.title}
                  className={`module-row${current ? " current" : ""}${done ? " done" : ""}${seqLocked ? " locked" : ""}`}
                >
                  <span className="module-node" aria-hidden="true">
                    {done ? (
                      <IconCheck size={17} />
                    ) : seqLocked || locked ? (
                      <IconLock size={15} />
                    ) : (
                      <span className="module-node-num">{i + 1}</span>
                    )}
                  </span>
                  <div className="module-row-body">
                    {m.roleplay && (
                      <span className="module-badge">
                        <IconSparkle size={11} /> AI roleplay
                      </span>
                    )}
                    <strong>{m.title}</strong>
                    <p>{m.desc}</p>
                    {m.grammar && m.grammar.length > 0 && (
                      <div className="module-grammar">
                        {m.grammar.map((g) => (
                          <span key={g} className="grammar-chip">
                            {g}
                          </span>
                        ))}
                      </div>
                    )}
                    {m.roleplay && (
                      <p className="module-roleplay">
                        <IconMic size={14} />
                        <span>
                          <strong>AI roleplay:</strong> {m.roleplay}
                        </span>
                      </p>
                    )}
                  </div>
                  <button
                    className={`module-play${locked || seqLocked ? " locked" : ""}${done ? " done" : ""}`}
                    onClick={() => {
                      if (locked) {
                        onLocked?.();
                        return;
                      }
                      if (seqLocked) {
                        onLockedLesson?.(m.title, prevIncompleteTitle(i));
                        return;
                      }
                      onOpenLesson(course.id, i);
                    }}
                    aria-label={
                      locked || seqLocked
                        ? `Locked: ${m.title}`
                        : `Watch lesson: ${m.title}`
                    }
                    title={
                      locked || seqLocked
                        ? "Locked — complete the previous lesson first"
                        : done
                          ? "Review lesson"
                          : "Watch lesson"
                    }
                  >
                    {locked || seqLocked ? (
                      <IconLock size={14} />
                    ) : done ? (
                      <IconCheck size={14} />
                    ) : (
                      <IconPlay size={14} />
                    )}
                  </button>
                </li>
              );
            })}
            <li className={`module-row checkpoint${allDone ? " done" : ""}`}>
              <span className="module-node checkpoint" aria-hidden="true">
                <IconFlag size={16} />
              </span>
              <div className="module-row-body">
                <strong>Checkpoint</strong>
                <p>
                  {allDone
                    ? `${course.title} complete — nicely done.`
                    : `Finish all ${totalLessons} lessons to complete this course and unlock the next level.`}
                </p>
              </div>
              <span className={`checkpoint-state${allDone ? " done" : ""}`}>
                {allDone ? <IconCheck size={14} /> : `${pct}%`}
              </span>
            </li>
          </ol>
        </section>

        <aside className="rail-card panel-card">
          {locked ? (
            <button className="btn-enroll" onClick={() => onLocked?.()}>
              <IconLock size={17} /> Level locked
            </button>
          ) : enrolled && course.live ? (
            <button className="btn-enroll" onClick={() => go({ k: "studio" })}>
              <IconMic size={17} /> Start live practice
            </button>
          ) : (
            <button
              className="btn-enroll"
              onClick={() => onToggleEnroll(course.id)}
              disabled={enrolled && !course.live}
            >
              {enrolled ? "You're enrolled" : "Enroll"}
            </button>
          )}
          {enrolled && (
            <button
              className="unenroll-link"
              onClick={() => onToggleEnroll(course.id)}
            >
              {course.live ? "Unenroll" : "Leave course"}
            </button>
          )}

          <div className="stat-row">
            <span>
              <IconLayers size={17} /> Lessons
            </span>
            <strong>{course.lessons}</strong>
          </div>
          <div className="stat-row">
            <span>
              <IconClock size={17} /> Duration
            </span>
            <strong>{formatDuration(course.minutes)}</strong>
          </div>
          <div className="stat-row">
            <span>
              <IconChart size={17} /> Level
            </span>
            <strong>{course.level}</strong>
          </div>
          <div className="stat-row">
            <span>
              <IconUsers size={17} /> Tutor
            </span>
            <strong className="stat-value">{course.mentor}</strong>
          </div>
          <div className="stat-row">
            <span>
              <IconBookmark size={17} /> Category
            </span>
            <strong>{course.category}</strong>
          </div>

          <p className="rail-note">
            {course.live
              ? "The voice tutor is live today — enrol and talk to Mia in the studio."
              : "Enrol to be first in line when the tutor for this course goes live."}
          </p>
        </aside>
      </div>
    </div>
  );
}

/* ----------------------------- Vocabulary ---------------------------- */

export function VocabView({
  cards,
  profile,
  go,
}: {
  cards: VocabularyCard[];
  profile: StudyProfile;
  go: Go;
}) {
  const tutorName = getTutorName(profile);
  return (
    <div className="view-stack">
      <div className="section-head">
        <h2>
          My words <span className="count">{cards.length}</span>
        </h2>
      </div>
      {cards.length === 0 ? (
        <section className="panel-card empty-state">
          <IconBookmark size={28} />
          <h3>No flashcards yet</h3>
          <p>
            Talk to {tutorName} in the Live Studio. Every word your tutor
            teaches you — and every word you get stuck on — lands here
            automatically.
          </p>
          <button className="btn-primary" onClick={() => go({ k: "studio" })}>
            <IconMic size={16} /> Open the Live Studio
          </button>
        </section>
      ) : (
        <div className="vocab-grid">
          {cards.map((card) => (
            <div key={card.id} className="flashcard big">
              <span className="german">{card.term}</span>
              <span className="english">{card.meaning}</span>
              {card.tip && <span className="tip">{card.tip}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------------------- Logged out ---------------------------- */

export function LoggedOutPage({
  name,
  onSignIn,
  onCreateAccount,
}: {
  name: string;
  onSignIn: () => void;
  onCreateAccount: () => void;
}) {
  return (
    <div className="logged-out-page">
      <header className="logged-out-topbar">
        <span className="brand">
          <span className="brand-mark">
            <IconCap size={22} />
          </span>
          <span className="brand-name">Sette</span>
        </span>
        <button type="button" className="signin-btn" onClick={onSignIn}>
          Sign in
        </button>
      </header>

      <main className="logged-out-main">
        <p className="eyebrow">Sette</p>
        <h1>
          {name ? <>You’ve been signed out, {name}.</> : "Welcome to Sette"}
        </h1>
        <p className="logged-out-sub">
          Thanks for studying with us. Your roadmap, course, words, and
          progress are safely saved — sign back in anytime and pick up right
          where you left off. New here? Sette turns your goals into a
          personal language course: chat with an AI coach, learn with video
          lessons, and speak out loud with a live tutor.
        </p>

        <div className="logged-out-actions">
          <button type="button" className="btn-primary" onClick={onSignIn}>
            Sign in
          </button>
          <button type="button" className="btn-outline" onClick={onCreateAccount}>
            Create account
          </button>
        </div>
        <div className="logged-out-features">
          <div className="feature-card">
            <span className="feature-icon">
              <IconRoute size={22} />
            </span>
            <h3>Roadmap Builder</h3>
            <p>
              Tell Coach what you want to learn — get a phased plan built
              around your time and goals.
            </p>
          </div>
          <div className="feature-card">
            <span className="feature-icon">
              <IconCap size={22} />
            </span>
            <h3>Your personal course</h3>
            <p>
              Your roadmap becomes a course with video lessons and progress
              tracking.
            </p>
          </div>
          <div className="feature-card">
            <span className="feature-icon">
              <IconMic size={22} />
            </span>
            <h3>Live voice tutor</h3>
            <p>
              Speak out loud with Mia or Sarah — they adapt to your level and
              save every new word as a flashcard.
            </p>
          </div>
        </div>

        <p className="logged-out-foot">
          Sette — learn German, English, Spanish, and French, your way.
        </p>
      </main>
    </div>
  );
}

/* ------------------------------ Progress ----------------------------- */

export function ProgressView({
  enrolled,
  cards,
  completed,
  profile,
  practiceSecToday,
  go,
}: {
  enrolled: string[];
  cards: VocabularyCard[];
  completed: string[];
  profile: StudyProfile;
  practiceSecToday: number;
  go: Go;
}) {
  const enrolledCourses = COURSES.filter((c) => enrolled.includes(c.id));

  const [savedRoadmap, setSavedRoadmap] = useState<{
    title: string;
    weeks: number;
  } | null>(null);
  useEffect(() => {
    try {
      const raw =
        window.localStorage.getItem("sette-roadmap-chat") ??
        window.localStorage.getItem("kiez-roadmap-chat");
      if (raw) {
        const parsed = JSON.parse(raw) as {
          roadmap?: { title?: string; weeks?: number } | null;
        };
        if (parsed.roadmap?.title) {
          setSavedRoadmap({
            title: parsed.roadmap.title,
            weeks: Number(parsed.roadmap.weeks) || 0,
          });
        }
      }
    } catch {
      /* no saved roadmap */
    }
  }, []);
  return (
    <div className="view-stack">
      <div className="section-head">
        <h2>My progress</h2>
      </div>

      <div className="progress-grid">
        <div className="stat-card panel-card">
          <span className="stat-big">{enrolled.length}</span>
          <span className="stat-label">Courses enrolled</span>
        </div>
        <div className="stat-card panel-card">
          <span className="stat-big">{cards.length}</span>
          <span className="stat-label">Words captured this session</span>
        </div>
        <div className="stat-card panel-card">
          <span className="stat-big">{completed.length}</span>
          <span className="stat-label">Lessons completed</span>
        </div>
        <div className="stat-card panel-card">
          <span className="stat-big">
            {Math.floor(practiceSecToday / 60)}
            <span className="stat-unit">/{profile.dailyGoalMinutes}m</span>
          </span>
          <span className="stat-label">Practised today, of your daily goal</span>
        </div>
        <div className="stat-card panel-card">
          <span className="stat-big">{profile.level}</span>
          <span className="stat-label">
            Studying {TARGET_LANGUAGE_NAMES[profile.targetLanguage]} ·{" "}
            {profile.nativeLanguage} support
          </span>
        </div>
      </div>

      {savedRoadmap && (
        <section className="panel-card">
          <span className="section-label">Your study roadmap</span>
          <h3 className="panel-subtitle roadmap-progress-title">
            {savedRoadmap.title}
          </h3>
          <p className="body-text roadmap-progress-meta">
            {savedRoadmap.weeks > 0
              ? `${savedRoadmap.weeks}-week plan`
              : "Personalized plan"}
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => go({ k: "roadmap" })}
          >
            View roadmap
          </button>
        </section>
      )}

      <section className="panel-card">
        <h3 className="panel-subtitle">Your courses</h3>
        {enrolledCourses.length === 0 ? (
          <p className="body-text">
            You have not enrolled yet. Pick a course and press Enroll — the
            café course tutor is already live.
          </p>
        ) : (
          <ul className="progress-course-list">
            {enrolledCourses.map((c) => (
              <li key={c.id}>
                <button onClick={() => go({ k: "course", id: c.id })}>
                  <strong>{c.title}</strong>
                  <span>{c.mentor}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <button className="btn-primary" onClick={() => go({ k: "studio" })}>
          <IconMic size={16} /> Continue practising
        </button>
      </section>

      {cards.length > 0 && (
        <section className="panel-card">
          <h3 className="panel-subtitle">Recently captured</h3>
          <div className="vocab-grid compact">
            {cards.slice(0, 6).map((card) => (
              <div key={card.id} className="flashcard">
                <span className="german">{card.term}</span>
                <span className="english">{card.meaning}</span>
              </div>
            ))}
          </div>
          <button className="text-link" onClick={() => go({ k: "vocab" })}>
            See all my words →
          </button>
        </section>
      )}
    </div>
  );
}

/* ----------------------------- Study plan ----------------------------- */

function PlanSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="plan-section">
      <h3>{title}</h3>
      {hint && <p className="plan-hint">{hint}</p>}
      {children}
    </section>
  );
}

function OptionGrid<T extends string>({
  options,
  value,
  onPick,
}: {
  options: Array<{ value: T; label: string; desc?: string }>;
  value: T;
  onPick: (v: T) => void;
}) {
  return (
    <div className="opt-grid">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={`opt-card ${value === o.value ? "selected" : ""}`}
          onClick={() => onPick(o.value)}
          aria-pressed={value === o.value}
        >
          <strong>{o.label}</strong>
          {o.desc && <span>{o.desc}</span>}
        </button>
      ))}
    </div>
  );
}

const PACE_PHRASES: Record<Pace, string> = {
  slow: "very slowly, in short chunks",
  relaxed: "at an easy, relaxed pace",
  natural: "at a natural conversational pace",
};

const CORRECTION_PHRASES: Record<CorrectionStyle, string> = {
  gentle: "gently recasts mistakes, no explanations",
  balanced: "recasts and adds a tiny hint when needed",
  direct: "recasts with a short, clear reason",
};

const GOAL_OPTIONS: Array<{ value: StudyGoal; label: string }> = [
  { value: "travel", label: "Travel" },
  { value: "work", label: "Work" },
  { value: "family", label: "Family & community" },
  { value: "exam", label: "Exam prep" },
  { value: "fun", label: "Just for fun" },
  { value: "culture", label: "Culture" },
  { value: "challenge", label: "Personal challenge" },
];

export function StudyPlanView({
  profile,
  onChange,
  onReset,
  onDeleteAccount,
  go,
}: {
  profile: StudyProfile;
  onChange: (next: StudyProfile) => void;
  onReset: () => void;
  onDeleteAccount?: () => Promise<boolean>;
  go: Go;
}) {
  const [showDelete, setShowDelete] = useState(false);
  const tutorName = getTutorName(profile);
  const targetName = TARGET_LANGUAGE_NAMES[profile.targetLanguage];
  const set = (patch: Partial<StudyProfile>) => onChange({ ...profile, ...patch });

  const nativeOptions = NATIVE_LANGUAGE_OPTIONS.filter((l) =>
    profile.targetLanguage === "de" ? l !== "Deutsch" : l !== "English",
  );

  const pickTarget = (t: TargetLanguage) => {
    const next = { ...profile, targetLanguage: t };
    const ownName: Record<TargetLanguage, string> = {
      de: "Deutsch",
      en: "English",
      es: "Español",
      fr: "Français",
    };
    const fallback: Record<TargetLanguage, string> = {
      de: "English",
      en: "Português",
      es: "English",
      fr: "English",
    };
    if (next.nativeLanguage === ownName[t]) {
      next.nativeLanguage = fallback[t];
    }
    // Tutor agents are per-language: switching target resets to its default.
    next.agentId = "";
    next.voice = defaultAgent(t).voice;
    onChange(next);
  };

  const toggleTopic = (id: string) => {
    if (profile.topics.includes(id)) {
      set({ topics: profile.topics.filter((x) => x !== id) });
    } else if (profile.topics.length < 3) {
      set({ topics: [...profile.topics, id] });
    }
  };

  const topicLabels = TOPIC_OPTIONS.filter((t) =>
    profile.topics.includes(t.id),
  ).map((t) => t.label);

  return (
    <div className="view-stack">
      <div className="section-head">
        <h2>My Study Plan</h2>
      </div>

      <div className="plan-layout">
        <div className="plan-main">
          <section className="panel-card">
            <PlanSection
              title="The basics"
              hint="Who you are, what you're learning, and the language your tutor can fall back to when you're stuck."
            >
              <label className="plan-label" htmlFor="plan-name">
                What should your tutor call you?{" "}
                <span className="plan-optional">(optional)</span>
              </label>
              <input
                id="plan-name"
                className="plan-input"
                value={profile.learnerName}
                maxLength={40}
                placeholder="Your name"
                onChange={(e) => set({ learnerName: e.target.value })}
              />

              <span className="plan-label">I&apos;m learning</span>
              <OptionGrid<TargetLanguage>
                value={profile.targetLanguage}
                onPick={pickTarget}
                options={[
                  { value: "de", label: "Deutsch", desc: "German with Mia, in her Berlin café" },
                  { value: "en", label: "English", desc: "English with Sarah, at the neighbourhood market" },
                  { value: "es", label: "Español", desc: "Spanish with Lucía, at a tapas bar in Madrid" },
                  { value: "fr", label: "Français", desc: "French with Camille, at a Paris café" },
                ]}
              />

              <label className="plan-label" htmlFor="plan-native">
                I already speak
              </label>
              <select
                id="plan-native"
                className="plan-input"
                value={profile.nativeLanguage}
                onChange={(e) => set({ nativeLanguage: e.target.value })}
              >
                {nativeOptions.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <p className="plan-hint">
                Your tutor glosses new {targetName} words in {profile.nativeLanguage} — briefly, mid-conversation.
              </p>
            </PlanSection>

            <PlanSection title="Level & pace">
              <span className="plan-label">My level</span>
              <OptionGrid<Level>
                value={profile.level}
                onPick={(level) => set({ level })}
                options={[
                  { value: "A1", label: "A1 · Beginner", desc: "Short sentences, one new word at a time" },
                  { value: "A2", label: "A2 · Elementary", desc: "Fuller sentences, everyday topics" },
                  { value: "B1", label: "B1 · Intermediate", desc: "Real conversation, brief explanations when asked" },
                  { value: "B2", label: "B2 · Upper-intermediate", desc: "Fluent everyday discussion and opinions" },
                ]}
              />
              <span className="plan-label">How fast should my tutor speak?</span>
              <OptionGrid<Pace>
                value={profile.pace}
                onPick={(pace) => set({ pace })}
                options={[
                  { value: "slow", label: "Slow & chunked", desc: "Very slow, big pauses, syllable help" },
                  { value: "relaxed", label: "Relaxed", desc: "Easy pace, new words repeated" },
                  { value: "natural", label: "Natural", desc: "Conversational speed, short sentences" },
                ]}
              />
            </PlanSection>

            <PlanSection
              title="Your tutor"
              hint="Specialist agents for your language — each with their own scenario and voice. Applies in the Live Studio."
            >
              <OptionGrid
                value={
                  profile.agentId ||
                  agentsForLanguage(profile.targetLanguage)[0]?.id ||
                  ""
                }
                onPick={(id) => {
                  const agent = AGENTS.find((a) => a.id === id);
                  set({
                    agentId: id,
                    ...(agent ? { voice: agent.voice } : {}),
                  });
                }}
                options={agentsForLanguage(profile.targetLanguage).map((a) => ({
                  value: a.id,
                  label: `${a.name} · ${a.title}`,
                  desc: a.desc,
                }))}
              />
            </PlanSection>

            <PlanSection
              title="Corrections"
              hint="How your tutor should handle your mistakes — always warmly, at most one per turn."
            >
              <OptionGrid<CorrectionStyle>
                value={profile.correctionStyle}
                onPick={(correctionStyle) => set({ correctionStyle })}
                options={[
                  { value: "gentle", label: "Gentle recast", desc: "Just repeats it correctly and moves on" },
                  { value: "balanced", label: "Balanced", desc: "Recast plus a tiny hint when it repeats" },
                  { value: "direct", label: "Direct", desc: "Recast plus a one-line reason why" },
                ]}
              />
            </PlanSection>
          </section>

          <section className="panel-card">
            <PlanSection title="Make it yours">
              <span className="plan-label">I&apos;m learning because…</span>
              <div className="chip-row">
                {GOAL_OPTIONS.map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    className={`chip-toggle ${profile.goal === g.value ? "selected" : ""}`}
                    onClick={() => set({ goal: g.value })}
                    aria-pressed={profile.goal === g.value}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <span className="plan-label">
                Talk about… <span className="plan-optional">(pick up to 3)</span>
              </span>
              <div className="chip-row">
                {TOPIC_OPTIONS.map((t) => {
                  const selected = profile.topics.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`chip-toggle ${selected ? "selected" : ""}`}
                      onClick={() => toggleTopic(t.id)}
                      aria-pressed={selected}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <span className="plan-label">
                I&apos;ll mostly use it…
              </span>
              <div className="chip-row">
                {[
                  { v: "work", l: "At work" },
                  { v: "travel", l: "Travelling" },
                  { v: "family", l: "Family & friends" },
                  { v: "daily", l: "Daily life" },
                  { v: "online", l: "Online" },
                ].map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    className={`chip-toggle ${profile.context === o.v ? "selected" : ""}`}
                    onClick={() =>
                      set({ context: profile.context === o.v ? "" : o.v })
                    }
                    aria-pressed={profile.context === o.v}
                  >
                    {o.l}
                  </button>
                ))}
              </div>

              <label className="plan-label" htmlFor="plan-deadline">
                Deadline or target <span className="plan-optional">(optional)</span>
              </label>
              <input
                id="plan-deadline"
                className="plan-input"
                type="text"
                maxLength={120}
                placeholder="e.g. trip to Berlin in March"
                value={profile.deadline}
                onChange={(e) => set({ deadline: e.target.value })}
              />

              <span className="plan-label">Tutor voice</span>
              <OptionGrid
                value={profile.voice}
                onPick={(voice) => set({ voice })}
                options={VOICE_OPTIONS.map((v) => ({ value: v.id, label: v.label }))}
              />

              <span className="plan-label">Daily practice goal</span>
              <div className="chip-row">
                {DAILY_GOALS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`chip-toggle ${profile.dailyGoalMinutes === m ? "selected" : ""}`}
                    onClick={() => set({ dailyGoalMinutes: m })}
                    aria-pressed={profile.dailyGoalMinutes === m}
                  >
                    {m} min
                  </button>
                ))}
              </div>
            </PlanSection>
          </section>
        </div>

        <aside className="panel-card preview-card">
          <div className="instructor-monogram small">{tutorName[0]}</div>
          <h3>Meet {tutorName}</h3>
          <p className="preview-sub">
            Your personalized {targetName} tutor
            {profile.learnerName ? ` for ${profile.learnerName}` : ""}
          </p>
          <ul className="outcome-list preview-list">
            <li>
              <IconCheck size={17} className="check-icon" />
              <span>
                Speaks {PACE_PHRASES[profile.pace]} at {profile.level} level
              </span>
            </li>
            <li>
              <IconCheck size={17} className="check-icon" />
              <span>Glosses in {profile.nativeLanguage} when you&apos;re stuck</span>
            </li>
            <li>
              <IconCheck size={17} className="check-icon" />
              <span>
                {CORRECTION_PHRASES[profile.correctionStyle][0].toUpperCase()}
                {CORRECTION_PHRASES[profile.correctionStyle].slice(1)}
              </span>
            </li>
            <li>
              <IconCheck size={17} className="check-icon" />
              <span>
                Weaves in{" "}
                {topicLabels.length ? topicLabels.join(", ").toLowerCase() : "everyday topics"}
              </span>
            </li>
            <li>
              <IconCheck size={17} className="check-icon" />
              <span>Daily goal: {profile.dailyGoalMinutes} minutes</span>
            </li>
          </ul>
          <button className="btn-primary preview-cta" onClick={() => go({ k: "studio" })}>
            <IconMic size={16} /> Start talking
          </button>
          <button type="button" className="text-link" onClick={onReset}>
            Reset to defaults
          </button>
          <p className="rail-note">
            Saved on this device. Your plan applies the next time you press
            Start Talking — if a session is already live, reconnect to apply
            changes.
          </p>
        </aside>
      </div>

      <section className="panel-card danger-zone">
        <h3>Delete account</h3>
        <p className="body-text">
          Permanently deletes your account and everything saved with it:
          profile, roadmap, generated courses, vocabulary, and progress.
          This cannot be undone.
        </p>
        <button
          type="button"
          className="btn-danger"
          onClick={() => setShowDelete(true)}
        >
          Delete my account
        </button>
      </section>

      {showDelete && (
        <DeleteAccountModal
          onClose={() => setShowDelete(false)}
          onDeleteAccount={onDeleteAccount}
        />
      )}
    </div>
  );
}

/* -------------------------------- Help -------------------------------- */

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "How does the Live Studio work?",
    a: "Press Start Talking and allow microphone access. Mia, the tutor, answers by voice in real time — you just talk. A transcript of the conversation appears beside you as you speak.",
  },
  {
    q: "I got stuck and switched to English. Did I break it?",
    a: "No — that is the design. Mia gives a tiny English gloss, repeats the German, and quietly saves the word as a flashcard. Falling back to English is how the vocabulary gets built.",
  },
  {
    q: "Where do my flashcards go?",
    a: "They appear in the studio sidebar during the session and are collected under “My words” in the sidebar. Longer-term saving and spaced repetition are on the roadmap.",
  },
  {
    q: "Which courses can I actually study today?",
    a: "Deutsch A1: Café in Berlin has a live voice tutor. English A1 and the AI courses are published as curricula you can enrol in — their tutors are in training.",
  },
  {
    q: "Do I need an account?",
    a: "Not for the live studio. Accounts, saved progress, and syncing your words across devices are planned next; everything here works without one today.",
  },
];

export function HelpView() {
  return (
    <div className="view-stack narrow">
      <div className="section-head">
        <h2>Help & FAQ</h2>
      </div>
      <section className="panel-card">
        {FAQS.map((f) => (
          <details key={f.q} className="faq-item">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>
    </div>
  );
}

/* ----------------------------- Coming soon ----------------------------- */

export function SoonView({ label, go }: { label: string; go: Go }) {
  return (
    <div className="view-stack narrow">
      <section className="panel-card empty-state">
        <IconSparkle size={28} />
        <h3>{label} — coming soon</h3>
        <p>
          This corner of the academy is still being built. The café tutor is
          live today, and the other courses are enrolling already.
        </p>
        <button className="btn-primary" onClick={() => go({ k: "home" })}>
          Back to courses
        </button>
      </section>
    </div>
  );
}
