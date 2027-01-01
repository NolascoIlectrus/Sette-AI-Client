"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RTVIEvent } from "@pipecat-ai/client-js";
import {
  usePipecatClient,
  useRTVIClientEvent,
} from "@pipecat-ai/client-react";
import {
  COURSES,
  type Course,
  lessonId,
  type CourseCategory,
  type GeneratedCourse,
  type View,
  getCourse,
} from "../lib/courses";
import {
  LEVEL_NAMES,
  computeLevelPath,
  courseCefrLevel,
  courseLanguage,
  isCourseLocked,
  levelIndex,
  type LevelPathEntry,
} from "../lib/levels";
import {
  DEFAULT_STUDY_PROFILE,
  TUTOR_NAMES,
  isVocabularyMessage,
  readPracticeTodaySec,
  type Level,
  type StudyProfile,
  type TargetLanguage,
  type VocabularyCard,
} from "../lib/types";
import TutorUI from "./TutorUI";
import LessonPlayer from "./LessonPlayer";
import OnboardingWizard from "./OnboardingWizard";
import { getTutorName } from "../lib/agents";
import RoadmapChat, { type RoadmapPlan } from "./RoadmapChat";
import {
  CourseView,
  HelpView,
  HomeView,
  LoggedOutPage,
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
  IconLock,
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
  // Our own JWT session lives in an httpOnly cookie set by the backend;
  // credentials:"include" sends it on every API call.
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
  const [studioResetKey, setStudioResetKey] = useState(0);
  const [loggedOutName, setLoggedOutName] = useState("");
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
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const authHydratedRef = useRef(false);
  const authGenRef = useRef(0);
  const cardsRef = useRef<VocabularyCard[]>([]);

  // Pull the signed-in user's saved data down from the server (local data
  // still works as the guest fallback and gets merged for vocabulary).
  const syncFromServer = useCallback(async () => {
    const gen = authGenRef.current;
    try {
      const [profileRes, roadmapRes, coursesRes, vocabRes, progressRes] =
        await Promise.all([
          apiFetch("/api/me/profile"),
          apiFetch("/api/me/roadmap"),
          apiFetch("/api/me/courses"),
          apiFetch("/api/me/vocabulary"),
          apiFetch("/api/me/progress"),
        ]);
      // A sign-out/reset happened while fetching: discard stale results
      // so the previous user's data can't rewrite local state afterwards.
      if (gen !== authGenRef.current) return;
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

  // Own JWT session (httpOnly cookie issued by our FastAPI backend).
  const client = usePipecatClient();
  const [authChecked, setAuthChecked] = useState(false);
  // Hard gate: no session => logged-out page only (no guest app access).
  const showLoggedOut = authChecked && !user;
  // Signed in but languages not yet chosen => mandatory onboarding.
  const showOnboarding = !!user && !profile.onboarded;
  const lastSyncedSubRef = useRef<string | null>(null);

  const checkSession = useCallback(async () => {
    try {
      const res = await apiFetch("/api/auth/me");
      const data = await res.json().catch(() => ({}));
      if (data.user) setUser(data.user as AuthUser);
    } catch {
      /* guest mode / server unreachable — gate below handles it */
    }
    setAuthChecked(true);
  }, []);

  // Signed in: sync the user's server data down (once per account).
  useEffect(() => {
    if (!user) return;
    if (lastSyncedSubRef.current !== user.email) {
      lastSyncedSubRef.current = user.email;
      void syncFromServer();
    }
  }, [user, syncFromServer]);

  // Which sign-in providers has the backend configured (password always;
  // Google only when GOOGLE_OAUTH_* env vars are set server-side).
  // Also surfaces a failed Google round-trip (?auth_error=google).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("auth_error") === "google") {
      setAuthError("Google sign-in failed — please try again or use email.");
      setSigninOpen(true);
      params.delete("auth_error");
      const clean = params.toString();
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${clean ? `?${clean}` : ""}`,
      );
    }
    apiFetch("/api/auth/providers")
      .then((r) => r.json())
      .then((d) => setGoogleEnabled(!!d.google))
      .catch(() => undefined);
  }, []);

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
        setAuthError(
          data.detail ||
            (authMode === "login"
              ? "Invalid email or password."
              : "Sign up failed — please try again."),
        );
        return;
      }
      setUser(data.user as AuthUser);
      setSigninOpen(false);
      setAuthPassword("");
    } catch {
      setAuthError("Could not reach the server — is it running on :7860?");
    } finally {
      setAuthBusy(false);
    }
  };

  // Full platform reset for sign-out: drop the previous user's synced
  // state everywhere (React state + localStorage), remount the studio
  // with a fresh transcript, and leave the studio view.
  const resetPlatformState = useCallback(() => {
    setCards([]);
    cardsRef.current = [];
    setServerRoadmap(null);
    setProfile(DEFAULT_STUDY_PROFILE);
    setMyCourses([]);
    setEnrolled([]);
    setCompleted([]);
    setPracticeTodaySec(0);
    authGenRef.current += 1;
    authHydratedRef.current = false;
    lastSyncedSubRef.current = null;
    setStudioResetKey((k) => k + 1);
    try {
      const d = new Date();
      const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      for (const key of [
        PROFILE_KEY,
        "kiez-academy-study-profile",
        MY_COURSES_KEY,
        "kiez-my-courses",
        ENROLLED_KEY,
        "kiez-academy-enrolled",
        COMPLETED_KEY,
        "kiez-academy-completed-lessons",
        "sette-roadmap-chat",
        "kiez-roadmap-chat",
        `sette-practice-${day}`,
        `kiez-practice-${day}`,
      ]) {
        window.localStorage.removeItem(key);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const signOut = async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      /* ignore */
    }
    try {
      await client?.disconnect();
    } catch {
      /* already disconnected */
    }
    setLoggedOutName(user?.name || "");
    setUser(null);
    resetPlatformState();
    setView({ k: "home" });
    // Note: showing the logged-out page is left to the session-null
    // effect below — setting it here too could override a user who
    // already clicked "Continue exploring" while disconnect was pending.
  };

  const deleteAccount = async (): Promise<boolean> => {
    try {
      const res = await apiFetch("/api/auth/account", {
        method: "DELETE",
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      if (!res.ok) return false;
    } catch {
      return false;
    }
    await signOut();
    return true;
  };

  // Session ended any other way (expiry/revocation): same reset + exit.
  const hadSessionRef = useRef(false);
  useEffect(() => {
    const currentName = user?.name;
    if (user) {
      hadSessionRef.current = true;
      return;
    }
    if (hadSessionRef.current) {
      hadSessionRef.current = false;
      try {
        void client?.disconnect();
      } catch {
        /* ignore */
      }
      if (currentName) setLoggedOutName(currentName);
      setUser(null);
      resetPlatformState();
      setView({ k: "home" });
      /* Logged-out page appears from the derived showLoggedOut gate. */
    }
  }, [user, client, resetPlatformState]);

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
    } catch {
      /* private mode — progress just won't persist */
    }
    // Always verify the session, even if local restore above failed.
    void checkSession();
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
        roadmap.course_id === "de-a2"
          ? "art-de"
          : roadmap.course_id === "fr-a1-everyday"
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

  // CEFR learning path per language: a level unlocks only when every
  // previous level is fully complete (the declared starting level counts
  // as placement for the levels below it).
  const levelPaths = useMemo(() => {
    const all = [...myCourses, ...COURSES];
    const byLang = {} as Record<TargetLanguage, LevelPathEntry[]>;
    (["de", "en", "es", "fr"] as TargetLanguage[]).forEach((lang) => {
      byLang[lang] = computeLevelPath({
        language: lang,
        declaredLevel: profile.level,
        courses: all,
        completed,
      });
    });
    return byLang;
  }, [myCourses, profile.level, completed]);

  const lockedCourseIds = useMemo(
    () =>
      [...myCourses, ...COURSES]
        .filter((c) =>
          isCourseLocked(c, levelPaths, profile.targetLanguage),
        )
        .map((c) => c.id),
    [myCourses, levelPaths, profile.targetLanguage],
  );

  const [lockNotice, setLockNotice] = useState<{
    levelName: string;
    prevName: string;
    prevDone: number;
    prevTotal: number;
    courseTitle?: string;
  } | null>(null);

  const [lessonLockNotice, setLessonLockNotice] = useState<{
    title: string;
    prevTitle: string;
  } | null>(null);

  const openLockForCourse = useCallback(
    (course: Course) => {
      const lang = courseLanguage(course, profile.targetLanguage);
      const path = levelPaths[lang];
      const idx = levelIndex(courseCefrLevel(course));
      const prev = path[idx - 1];
      setLockNotice({
        levelName: path[idx]?.name ?? LEVEL_NAMES[courseCefrLevel(course)],
        prevName: prev?.name ?? "the previous level",
        prevDone: prev?.done ?? 0,
        prevTotal: prev?.moduleCount ?? 0,
        courseTitle: course.title,
      });
    },
    [levelPaths, profile.targetLanguage],
  );

  const openLockForLevel = useCallback(
    (entry: LevelPathEntry) => {
      const path = levelPaths[profile.targetLanguage];
      const prev = path[levelIndex(entry.level) - 1];
      setLockNotice({
        levelName: entry.name,
        prevName: prev?.name ?? "the previous level",
        prevDone: prev?.done ?? 0,
        prevTotal: prev?.moduleCount ?? 0,
      });
    },
    [levelPaths, profile.targetLanguage],
  );

  const lockNamesForCourse = (course: Course) => {
    const lang = courseLanguage(course, profile.targetLanguage);
    const idx = levelIndex(courseCefrLevel(course));
    return {
      levelName:
        levelPaths[lang][idx]?.name ?? LEVEL_NAMES[courseCefrLevel(course)],
      prevName: levelPaths[lang][idx - 1]?.name ?? "the previous level",
    };
  };

  const toggleEnroll = useCallback(
    (id: string) => {
      const course = [...myCourses, ...COURSES].find((c) => c.id === id);
      if (
        course &&
        !enrolled.includes(id) &&
        isCourseLocked(course, levelPaths, profile.targetLanguage)
      ) {
        openLockForCourse(course);
        return;
      }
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
    },
    [
      enrolled,
      levelPaths,
      myCourses,
      profile.targetLanguage,
      openLockForCourse,
    ],
  );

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

  const go = useCallback(
    (v: View) => {
      // Central lock guard: every entry point (course cards, topbar
      // search, featured hero, lesson back-links…) goes through here,
      // so a locked level's course/lesson can never be opened.
      if (v.k === "course" || v.k === "lesson") {
        const id = v.k === "course" ? v.id : v.courseId;
        const course = [...myCourses, ...COURSES].find((c) => c.id === id);
        if (
          course &&
          isCourseLocked(course, levelPaths, profile.targetLanguage)
        ) {
          openLockForCourse(course);
          setSearchOpen(false);
          setQuery("");
          return;
        }
        // Sequential lessons: a lesson opens only after every previous
        // lesson in the same course is complete (reviews always allowed).
        if (course && v.k === "lesson") {
          const idx = v.index;
          const seqLocked =
            !completed.includes(lessonId(course.id, idx)) &&
            course.modules
              .slice(0, idx)
              .some((_, j) => !completed.includes(lessonId(course.id, j)));
          if (seqLocked) {
            const prevIdx = course.modules.findIndex(
              (_, j) => j < idx && !completed.includes(lessonId(course.id, j)),
            );
            setLessonLockNotice({
              title: course.modules[idx]?.title ?? "Lesson",
              prevTitle:
                course.modules[prevIdx]?.title ?? "the previous lesson",
            });
            setSearchOpen(false);
            setQuery("");
            return;
          }
        }
      }
      setView(v);
      setSearchOpen(false);
      setQuery("");
    },
    [
      levelPaths,
      myCourses,
      profile.targetLanguage,
      openLockForCourse,
      completed,
    ],
  );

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

  const authModal = signinOpen ? (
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
        {googleEnabled && (
          <>
            <a className="social-btn" href={`${API_BASE}/api/auth/google/login`}>
              <span className="social-g" aria-hidden="true">
                G
              </span>
              Continue with Google
            </a>
            <div className="auth-divider" aria-hidden="true">
              <span>or with email</span>
            </div>
          </>
        )}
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
          One account for everything — your roadmap, course, tutor settings,
          and words follow you across devices.
        </p>
      </div>
    </div>
  ) : null;

  if (!authChecked) {
    return <div className="academy-loading">Loading Sette…</div>;
  }

  return (
    <>
      {showLoggedOut ? (
        <>
          <LoggedOutPage
            name={loggedOutName}
            onSignIn={() => {
              setAuthMode("login");
              setSigninOpen(true);
            }}
            onCreateAccount={() => {
              setAuthMode("register");
              setSigninOpen(true);
            }}
          />
          {authModal}
        </>
      ) : showOnboarding ? (
        <OnboardingWizard
          profile={profile}
          userName={user?.name}
          onComplete={(next) => {
            updateProfile(next);
            setView({ k: "roadmap" });
          }}
          onSignOut={() => void signOut()}
          onDeleteAccount={deleteAccount}
        />
      ) : (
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
            key={studioResetKey}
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
              levelPath={levelPaths[profile.targetLanguage]}
              lockedCourseIds={lockedCourseIds}
              onLockedCourse={openLockForCourse}
              onLockedLevel={openLockForLevel}
            />
          )}
          {view.k === "course" && (
            <CourseView
              course={resolveCourse(view.id)}
              enrolled={enrolled.includes(view.id)}
              completed={completed}
              onToggleEnroll={toggleEnroll}
              onOpenLesson={(courseId, index) => {
                const c = resolveCourse(courseId);
                if (
                  isCourseLocked(c, levelPaths, profile.targetLanguage)
                ) {
                  openLockForCourse(c);
                  return;
                }
                go({ k: "lesson", courseId, index });
              }}
              go={go}
              locked={isCourseLocked(
                resolveCourse(view.id),
                levelPaths,
                profile.targetLanguage,
              )}
              lockedLevelName={
                lockNamesForCourse(resolveCourse(view.id)).levelName
              }
              lockedPrevName={
                lockNamesForCourse(resolveCourse(view.id)).prevName
              }
              onLocked={() => openLockForCourse(resolveCourse(view.id))}
              onLockedLesson={(lessonTitle, prevTitle) =>
                setLessonLockNotice({ title: lessonTitle, prevTitle })
              }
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
              onDeleteAccount={deleteAccount}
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
              Tip: you can browse courses while{" "}
              {getTutorName(profile)} is listening — your session stays live
              in the background.
            </p>
          )}
        </div>
        )}
      </div>

      {lockNotice && (
        <div
          className="modal-backdrop"
          onClick={() => setLockNotice(null)}
        >
          <div
            className="modal-card level-lock-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Level locked"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setLockNotice(null)}
              aria-label="Close"
            >
              <IconX size={18} />
            </button>
            <span className="level-lock-icon" aria-hidden="true">
              <IconLock size={22} />
            </span>
            <h2>{lockNotice.levelName} is locked</h2>
            <p>
              Complete <strong>{lockNotice.prevName}</strong> first
              {lockNotice.prevTotal > 0 &&
                ` (${lockNotice.prevDone}/${lockNotice.prevTotal} lessons done)`}{" "}
              to unlock {lockNotice.levelName}
              {lockNotice.courseTitle ? (
                <>
                  {" "}
                  — <em>{lockNotice.courseTitle}</em>
                </>
              ) : (
                ""
              )}
              . Finish every lesson in the current level and the next one
              opens automatically.
            </p>
            <div className="delete-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setLockNotice(null);
                  go({ k: "home" });
                }}
              >
                Back to my path
              </button>
            </div>
          </div>
        </div>
      )}

      {lessonLockNotice && (
        <div
          className="modal-backdrop"
          onClick={() => setLessonLockNotice(null)}
        >
          <div
            className="modal-card level-lock-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Lesson locked"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setLessonLockNotice(null)}
              aria-label="Close"
            >
              <IconX size={18} />
            </button>
            <span className="level-lock-icon" aria-hidden="true">
              <IconLock size={22} />
            </span>
            <h2>Lesson locked</h2>
            <p>
              Complete <strong>{lessonLockNotice.prevTitle}</strong> first
              to unlock <strong>{lessonLockNotice.title}</strong>. Lessons
              open in order — finish the current one and the next appears.
            </p>
            <div className="delete-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => setLessonLockNotice(null)}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {authModal}
    </div>
      )}
    </>
  );
}
