"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RTVIEvent } from "@pipecat-ai/client-js";
import { useRTVIClientEvent } from "@pipecat-ai/client-react";
import {
  COURSES,
  type CourseCategory,
  type GeneratedCourse,
  type View,
  getCourse,
} from "../lib/courses";
import {
  DEFAULT_STUDY_PROFILE,
  isVocabularyMessage,
  readPracticeTodaySec,
  type StudyProfile,
  type VocabularyCard,
} from "../lib/types";
import TutorUI from "./TutorUI";
import LessonPlayer from "./LessonPlayer";
import RoadmapChat, { type RoadmapPlan } from "./RoadmapChat";
import {
  CourseView,
  HelpView,
  HomeView,
  ProgressView,
  SoonView,
  StudyPlanView,
  VocabView,
} from "./views";
import {
  IconBook,
  IconBookmark,
  IconCap,
  IconChart,
  IconCheck,
  IconChevron,
  IconGlobe,
  IconHelp,
  IconHome,
  IconMic,
  IconRoute,
  IconSearch,
  IconSliders,
  IconSparkle,
  IconUsers,
  IconX,
} from "./icons";

const ENROLLED_KEY = "sette-academy-enrolled";
const COMPLETED_KEY = "sette-academy-completed-lessons";
const PROFILE_KEY = "sette-academy-study-profile";
const MY_COURSES_KEY = "sette-my-courses";

const API_BASE = (
  process.env.NEXT_PUBLIC_PIPECAT_OFFER_URL ?? "http://localhost:7860/api/offer"
).replace(/\/api\/offer$/, "");

function apiFetch(path: string, init?: RequestInit) {
  return fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...init,
  });
}

interface AuthUser {
  email: string;
  name: string;
}

type CategoryFilter = "All" | CourseCategory;

export default function AcademyApp() {
  const [view, setView] = useState<View>({ k: "home" });
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [enrolled, setEnrolled] = useState<string[]>([]);
  const [completed, setCompleted] = useState<string[]>([]);
  const [profile, setProfile] = useState<StudyProfile>(DEFAULT_STUDY_PROFILE);
  const [myCourses, setMyCourses] = useState<GeneratedCourse[]>([]);
  const [practiceTodaySec, setPracticeTodaySec] = useState(0);
  const [cards, setCards] = useState<VocabularyCard[]>([]);
  const [signinOpen, setSigninOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [serverRoadmap, setServerRoadmap] = useState<unknown>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const authHydratedRef = useRef(false);
  const cardsRef = useRef<VocabularyCard[]>([]);

  // Pull the signed-in user's saved data down from the server (local data
  // still works as the guest fallback and gets merged for vocabulary).
  const syncFromServer = useCallback(async () => {
    try {
      const [profileRes, roadmapRes, coursesRes, vocabRes, progressRes] =
        await Promise.all([
          apiFetch("/api/me/profile"),
          apiFetch("/api/me/roadmap"),
          apiFetch("/api/me/courses"),
          apiFetch("/api/me/vocabulary"),
          apiFetch("/api/me/progress"),
        ]);
      if (profileRes.ok) {
        const data = (await profileRes.json()).profile;
        if (data) {
          const p = { ...DEFAULT_STUDY_PROFILE, ...data };
          setProfile(p);
          try {
            window.localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
          } catch { /* ignore */ }
        }
      }
      if (roadmapRes.ok) {
        const st = (await roadmapRes.json()).state;
        if (st) setServerRoadmap(st);
      }
      if (coursesRes.ok) {
        const list = (await coursesRes.json()).courses;
        if (Array.isArray(list) && list.length) {
          setMyCourses(list as GeneratedCourse[]);
          try {
            window.localStorage.setItem(MY_COURSES_KEY, JSON.stringify(list));
          } catch { /* ignore */ }
        }
      }
      if (progressRes.ok) {
        const prog = await progressRes.json();
        if (Array.isArray(prog.enrolled)) {
          setEnrolled(prog.enrolled);
          try { window.localStorage.setItem(ENROLLED_KEY, JSON.stringify(prog.enrolled)); } catch { /* ignore */ }
        }
        if (Array.isArray(prog.completed)) {
          setCompleted(prog.completed);
          try { window.localStorage.setItem(COMPLETED_KEY, JSON.stringify(prog.completed)); } catch { /* ignore */ }
        }
        const d = new Date();
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const sec = prog.practiceDays?.[key];
        if (typeof sec === "number") {
          setPracticeTodaySec(sec);
          try { window.localStorage.setItem(`sette-practice-${key}`, String(sec)); } catch { /* ignore */ }
        }
      }
      if (vocabRes.ok) {
        const serverCards = (await vocabRes.json()).cards;
        if (Array.isArray(serverCards)) {
          const merged = [...serverCards] as VocabularyCard[];
          for (const c of cardsRef.current) {
            if (!merged.some((s) => s.term.toLowerCase() === c.term.toLowerCase())) {
              merged.push(c);
              void apiFetch("/api/me/vocabulary", {
                method: "POST",
                body: JSON.stringify({ term: c.term, meaning: c.meaning, tip: c.tip }),
              }).catch(() => undefined);
            }
          }
          cardsRef.current = merged;
          setCards(merged);
        }
      }
    } catch {
      /* offline — local data still works */
    }
    authHydratedRef.current = true;
  }, []);

  const checkSession = useCallback(async () => {
    try {
      const res = await apiFetch("/api/auth/me");
      if (!res.ok) return;
      const data = await res.json();
      if (data.user) {
        setUser(data.user as AuthUser);
        await syncFromServer();
      }
    } catch {
      /* guest mode */
    }
  }, [syncFromServer]);

  const authSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await apiFetch(
        authMode === "register" ? "/api/auth/register" : "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify(
            authMode === "register"
              ? { email: authEmail, password: authPassword, name: authName }
              : { email: authEmail, password: authPassword },
          ),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.detail || "Sign in failed — please try again.");
        return;
      }
      setUser(data.user as AuthUser);
      setSigninOpen(false);
      setAuthPassword("");
      await syncFromServer();
    } catch {
      setAuthError("Could not reach the server — is it running on :7860?");
    } finally {
      setAuthBusy(false);
    }
  };

  const signOut = async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      /* ignore */
    }
    setUser(null);
    authHydratedRef.current = false;
  };

  const handlePracticeDelta = useCallback(
    (deltaSec: number) => {
      setPracticeTodaySec((prev) => prev + deltaSec);
      if (user) {
        const d = new Date();
        const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        void apiFetch("/api/me/practice", {
          method: "POST",
          body: JSON.stringify({ deltaSec, date }),
        }).catch(() => undefined);
      }
    },
    [user],
  );

  const syncRoadmapState = useCallback(
    (state: unknown) => {
      if (!user) return;
      void apiFetch("/api/me/roadmap", {
        method: "PUT",
        body: JSON.stringify({ state }),
      }).catch(() => undefined);
    },
    [user],
  );

  // Restore enrolments (localStorage only — no account needed yet).
  useEffect(() => {
    try {
      const getBoth = (k: string) =>
        window.localStorage.getItem(k) ??
        window.localStorage.getItem(k.replace(/^sette-/, "kiez-"));
      const rawE = getBoth(ENROLLED_KEY);
      if (rawE) setEnrolled(JSON.parse(rawE) as string[]);
      const rawC = getBoth(COMPLETED_KEY);
      if (rawC) setCompleted(JSON.parse(rawC) as string[]);
      const rawP = getBoth(PROFILE_KEY);
      if (rawP) {
        setProfile({ ...DEFAULT_STUDY_PROFILE, ...(JSON.parse(rawP) as Partial<StudyProfile>) });
      }
      setPracticeTodaySec(readPracticeTodaySec());
      const rawM = getBoth(MY_COURSES_KEY);
      if (rawM) {
        const parsedCourses = JSON.parse(rawM) as unknown;
        if (Array.isArray(parsedCourses)) {
          setMyCourses(parsedCourses as GeneratedCourse[]);
        }
      }
      // First run: land on the Roadmap Builder chat before anything else.
      let hasRoadmap = false;
      try {
        const rawR = getBoth("sette-roadmap-chat");
        if (rawR) hasRoadmap = Boolean(JSON.parse(rawR)?.roadmap);
      } catch {
        hasRoadmap = false;
      }
      if (!hasRoadmap) setView({ k: "roadmap" });
      void checkSession();
    } catch {
      /* private mode — progress just won't persist */
    }
  }, []);

  const updateProfile = useCallback(
    (next: StudyProfile) => {
      setProfile(next);
      try {
        window.localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      if (user) {
        void apiFetch("/api/me/profile", {
          method: "PUT",
          body: JSON.stringify({ profile: next }),
        }).catch(() => undefined);
      }
    },
    [user],
  );

  const resetProfile = useCallback(() => {
    setProfile(DEFAULT_STUDY_PROFILE);
    try {
      window.localStorage.removeItem(PROFILE_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  /** Turn a finished roadmap into a personal course (once per roadmap). */
  const createMyCourse = useCallback(
    (roadmap: RoadmapPlan): string => {
      const roadmapKey = `${roadmap.title}|${roadmap.weeks}`;
      const existing = myCourses.find((c) => c.roadmapKey === roadmapKey);
      if (existing) return existing.id;

      const slug =
        roadmap.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 40) || "course";
      const id = `mine-${slug}-${Date.now().toString(36)}`;
      const text = `${roadmap.title} ${roadmap.summary}`.toLowerCase();
      const gradient: GeneratedCourse["gradient"] =
        roadmap.course_id === "fr-a1-everyday"
          ? "art-ai"
          : roadmap.course_id === "es-a1-everyday"
            ? "art-en"
            : roadmap.course_id === "en-a1-everyday"
              ? "art-en"
              : roadmap.course_id === "de-a1-cafe"
                ? "art-de"
                : /spanish|español|espanol/.test(text)
                  ? "art-en"
                  : /french|français|francais/.test(text)
                    ? "art-ai"
                    : /english|ingl[eê]s/.test(text)
                      ? "art-en"
                      : "art-de";
      const category: CourseCategory = "Languages";
      const topics = Array.from(
        new Set(roadmap.phases.flatMap((p) => p.topics)),
      ).slice(0, 3);

      const course: GeneratedCourse = {
        id,
        title: roadmap.title,
        subtitle: roadmap.summary.slice(0, 160),
        badge: "My Course",
        category,
        level: profile.level,
        lessons: roadmap.phases.length,
        minutes: Math.max(
          30,
          roadmap.weeks * 5 * (profile.dailyGoalMinutes || 10),
        ),
        tags: topics.map((t) => (t.startsWith("#") ? t : `#${t}`)),
        overview: roadmap.summary,
        outcomes: roadmap.milestones,
        modules: roadmap.phases.map((p) => ({
          title: p.title,
          desc: p.goals.join(" · "),
        })),
        gradient,
        live: true,
        mentor: "Roadmap Coach · Live Studio",
        roadmapKey,
        createdAt: Date.now(),
      };

      setMyCourses((prev) => {
        if (prev.some((c) => c.roadmapKey === roadmapKey)) return prev;
        const next = [course, ...prev];
        try {
          window.localStorage.setItem(MY_COURSES_KEY, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        return next;
      });
      if (user) {
        void apiFetch("/api/me/courses", {
          method: "POST",
          body: JSON.stringify({ course }),
        }).catch(() => undefined);
      }
      return id;
    },
    [myCourses, profile, user],
  );

  // Push enrolment/completion changes to the server when signed in.
  useEffect(() => {
    if (!user || !authHydratedRef.current) return;
    const t = window.setTimeout(() => {
      void apiFetch("/api/me/progress", {
        method: "PUT",
        body: JSON.stringify({ enrolled, completed }),
      }).catch(() => undefined);
    }, 600);
    return () => window.clearTimeout(t);
  }, [enrolled, completed, user]);

  const toggleCompleted = useCallback((id: string) => {
    setCompleted((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      try {
        window.localStorage.setItem(COMPLETED_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const toggleEnroll = useCallback((id: string) => {
    setEnrolled((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      try {
        window.localStorage.setItem(ENROLLED_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  // Silent vocabulary cards from the server tool handler — lifted here so
  // the studio sidebar, My words, and Progress all share one list.
  useRTVIClientEvent(
    RTVIEvent.ServerMessage,
    useCallback((message) => {
      const data = (message as { data?: unknown })?.data;
      if (!isVocabularyMessage(data)) return;
      const term = data.term ?? data.german ?? "";
      if (
        !term ||
        cardsRef.current.some((c) => c.term.toLowerCase() === term.toLowerCase())
      ) {
        return;
      }
      const card: VocabularyCard = {
        id: data.id,
        term,
        meaning: data.meaning ?? data.english ?? "",
        tip: data.tip ?? "",
        created_at: data.created_at,
      };
      cardsRef.current = [card, ...cardsRef.current];
      setCards(cardsRef.current);
      if (user) {
        void apiFetch("/api/me/vocabulary", {
          method: "POST",
          body: JSON.stringify({
            term: card.term,
            meaning: card.meaning,
            tip: card.tip,
          }),
        }).catch(() => undefined);
      }
    }, [user]),
  );

  const go = useCallback((v: View) => {
    setView(v);
    setSearchOpen(false);
    setQuery("");
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view]);

  const openCategory = useCallback(
    (c: CategoryFilter) => {
      setCategory(c);
      go({ k: "home" });
    },
    [go],
  );

  const goStories = useCallback(() => {
    go({ k: "home" });
    window.setTimeout(() => {
      document
        .getElementById("stories")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }, [go]);

  const allCourses = [...myCourses, ...COURSES];
  const resolveCourse = (id: string) =>
    allCourses.find((c) => c.id === id) ?? getCourse(id);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allCourses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q)),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, myCourses]);

  const isStudio = view.k === "studio";
  const isLesson = view.k === "lesson";

  const navItem = (
    label: string,
    icon: React.ReactNode,
    active: boolean,
    onClick: () => void,
    extra?: React.ReactNode,
  ) => (
    <button
      className={`nav-item ${active ? "active" : ""}`}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
    >
      <span className="nav-icon">{icon}</span>
      <span className="nav-label">{label}</span>
      {extra}
    </button>
  );

  return (
    <div className="academy">
      {!isLesson && (
      <aside className="academy-sidebar">
        <button className="brand" onClick={() => go({ k: "home" })}>
          <span className="brand-mark">
            <IconCap size={22} />
          </span>
          <span className="brand-name">Sette</span>
        </button>

        <nav className="academy-nav" aria-label="Academy">
          {navItem("Home", <IconHome size={20} />, view.k === "home", () =>
            go({ k: "home" }),
          )}
          {navItem("Roadmap Builder", <IconRoute size={20} />, view.k === "roadmap", () =>
            go({ k: "roadmap" }),
          )}
          {navItem(
            "Live Studio",
            <IconMic size={20} />,
            isStudio,
            () => go({ k: "studio" }),
            <span className="nav-live-dot" title="Voice tutor is live" />,
          )}

          <div className="has-flyout">
            {navItem("Courses", <IconCap size={20} />, view.k === "course", () =>
              openCategory("All"),
            )}
            <span className="nav-chevron">
              <IconChevron size={15} />
            </span>
            <div className="flyout" role="menu">
              <button onClick={() => go({ k: "course", id: "de-a1-cafe" })}>
                <IconGlobe size={18} /> Deutsch A1
              </button>
              <button onClick={() => go({ k: "course", id: "en-a1-everyday" })}>
                <IconGlobe size={18} /> English A1
              </button>
              <button onClick={() => go({ k: "course", id: "es-a1-everyday" })}>
                <IconGlobe size={18} /> Español A1
              </button>
              <button onClick={() => go({ k: "course", id: "fr-a1-everyday" })}>
                <IconGlobe size={18} /> Français A1
              </button>
            </div>
          </div>

          {navItem(
            "My words",
            <IconBookmark size={20} />,
            view.k === "vocab",
            () => go({ k: "vocab" }),
            cards.length > 0 ? <span className="nav-count">{cards.length}</span> : undefined,
          )}
          {navItem("My Study Plan", <IconSliders size={20} />, view.k === "plan", () =>
            go({ k: "plan" }),
          )}
          {navItem("Communities", <IconUsers size={20} />, false, () =>
            go({ k: "soon", label: "Communities" }),
          )}

          <div className="nav-divider" />
          {navItem("Progress", <IconChart size={20} />, view.k === "progress", () =>
            go({ k: "progress" }),
          )}

          <div className="has-flyout">
            {navItem("Stories", <IconBook size={20} />, false, goStories)}
            <span className="nav-chevron">
              <IconChevron size={15} />
            </span>
            <div className="flyout" role="menu">
              <button onClick={goStories}>
                <IconUsers size={18} /> Learner stories
              </button>
              <button onClick={() => go({ k: "soon", label: "From the café" })}>
                <IconBook size={18} /> From the café
              </button>
              <button onClick={() => go({ k: "soon", label: "Learning science" })}>
                <IconSparkle size={18} /> Learning science
              </button>
            </div>
          </div>

          {navItem("Help", <IconHelp size={20} />, view.k === "help", () =>
            go({ k: "help" }),
          )}
        </nav>

        <div className="sidebar-foot">
          <span className="powered-pill">
            Powered by <strong>Pipecat · Gemini Live</strong>
          </span>
        </div>
      </aside>
      )}

      <div className="academy-main">
        {!isLesson && (
        <header className="topbar">
          <div className="search-wrap">
            <span className="search-icon">
              <IconSearch size={17} />
            </span>
            <input
              className="search-input"
              placeholder="Search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchResults[0]) {
                  go({ k: "course", id: searchResults[0].id });
                }
                if (e.key === "Escape") setSearchOpen(false);
              }}
              aria-label="Search courses"
            />
            {searchOpen && query.trim() && (
              <div className="search-results">
                {searchResults.length === 0 ? (
                  <p className="search-empty">No courses match “{query}”.</p>
                ) : (
                  searchResults.map((c) => (
                    <button
                      key={c.id}
                      className="search-result"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => go({ k: "course", id: c.id })}
                    >
                      <span className={`search-thumb art ${c.gradient}`} />
                      <span>
                        <strong>{c.title}</strong>
                        <small>
                          {c.category} · {c.level}
                        </small>
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
          {user ? (
            <>
              <span className="user-chip" title={user.email}>
                {user.name || user.email}
              </span>
              <button className="signin-btn" onClick={() => void signOut()}>
                Sign out
              </button>
            </>
          ) : (
            <button className="signin-btn" onClick={() => setSigninOpen(true)}>
              Sign in
            </button>
          )}
        </header>
        )}

        {/* Studio stays mounted (hidden) so a live voice session survives
            browsing to a course page, a lesson, and back. */}
        <div
          className={isStudio ? "academy-content" : undefined}
          style={{ display: isStudio ? "block" : "none" }}
        >
          <TutorUI
            cards={cards}
            profile={profile}
            onPracticeDelta={handlePracticeDelta}
          />
        </div>

        {view.k === "lesson" ? (
          <LessonPlayer
            course={resolveCourse(view.courseId)}
            index={view.index}
            go={go}
            completed={completed}
            onToggleComplete={toggleCompleted}
          />
        ) : (
        <div className="academy-content">

          {view.k === "home" && (
            <HomeView
              go={go}
              category={category}
              setCategory={setCategory}
              enrolled={enrolled}
              profile={profile}
              courses={allCourses}
            />
          )}
          {view.k === "course" && (
            <CourseView
              course={resolveCourse(view.id)}
              enrolled={enrolled.includes(view.id)}
              onToggleEnroll={toggleEnroll}
              onOpenLesson={(courseId, index) =>
                go({ k: "lesson", courseId, index })
              }
              go={go}
            />
          )}
          {view.k === "vocab" && (
            <VocabView cards={cards} profile={profile} go={go} />
          )}
          {view.k === "plan" && (
            <StudyPlanView
              profile={profile}
              onChange={updateProfile}
              onReset={resetProfile}
              go={go}
            />
          )}
          {view.k === "roadmap" && (
            <RoadmapChat
              profile={profile}
              go={go}
              onRoadmapReady={createMyCourse}
              user={user}
              serverState={serverRoadmap}
              onSyncRoadmap={syncRoadmapState}
            />
          )}
          {view.k === "progress" && (
            <ProgressView
              enrolled={enrolled}
              cards={cards}
              completed={completed}
              profile={profile}
              practiceSecToday={practiceTodaySec}
              go={go}
            />
          )}
          {view.k === "help" && <HelpView />}
          {view.k === "soon" && <SoonView label={view.label} go={go} />}
          {isStudio && (
            <p className="studio-footnote">
              Tip: you can browse courses while Mia is listening — your session
              stays live in the background.
            </p>
          )}
        </div>
        )}
      </div>

      {signinOpen && (
        <div className="modal-backdrop" onClick={() => setSigninOpen(false)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-label="Sign in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSigninOpen(false)}
              aria-label="Close"
            >
              <IconX size={18} />
            </button>
            <h2>
              {authMode === "login" ? "Welcome back" : "Create your account"}
            </h2>
            <p>
              {authMode === "login"
                ? "Sign in to sync your profile, roadmap, courses, and words across devices."
                : "Join Sette — your roadmap, course, and tutor settings, saved to your account."}
            </p>
            <div className="auth-tabs" role="tablist" aria-label="Sign in or create account">
              <button
                type="button"
                className={authMode === "login" ? "active" : ""}
                onClick={() => {
                  setAuthMode("login");
                  setAuthError(null);
                }}
              >
                Sign in
              </button>
              <button
                type="button"
                className={authMode === "register" ? "active" : ""}
                onClick={() => {
                  setAuthMode("register");
                  setAuthError(null);
                }}
              >
                Create account
              </button>
            </div>
            <form className="auth-form" onSubmit={(e) => void authSubmit(e)}>
              {authMode === "register" && (
                <input
                  type="text"
                  placeholder="Your name"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  aria-label="Name"
                />
              )}
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                aria-label="Email address"
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="Password (8+ characters)"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                aria-label="Password"
              />
              {authError && (
                <p className="error-box auth-error" role="alert">
                  {authError}
                </p>
              )}
              <button type="submit" className="btn-primary auth-submit" disabled={authBusy}>
                {authBusy
                  ? "Working…"
                  : authMode === "login"
                    ? "Sign in"
                    : "Create account"}
              </button>
            </form>
            <p className="rail-note">
              No account? Everything still works locally — sign in anytime to
              sync across devices.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
