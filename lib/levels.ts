import { lessonId, type Course } from "./courses";
import type { Level, TargetLanguage } from "./types";

/**
 * Content organisation by CEFR level with mandatory progression:
 * a level is unlocked only when every previous level is complete
 * (all of its lessons finished) — or satisfied by placement, i.e. the
 * learner declared a higher starting level in onboarding.
 *
 * Lessons are the playable units: one per course module, addressed by
 * `lessonId(courseId, moduleIndex)` and tracked in the `completed` list.
 */

export const CEFR_LEVELS: Level[] = ["A1", "A2", "B1", "B2"];

export const LEVEL_NAMES: Record<Level, string> = {
  A1: "Beginner A1",
  A2: "Elementary A2",
  B1: "Intermediate B1",
  B2: "Upper-Intermediate B2",
};

export function levelIndex(level: Level): number {
  return CEFR_LEVELS.indexOf(level);
}

/** CEFR level of a course, parsed from its display label ("A2 · Elementary"). */
export function courseCefrLevel(course: Course): Level {
  const m = course.level.toUpperCase().match(/^(A1|A2|B1|B2)\b/);
  return (m?.[1] as Level | undefined) ?? "A1";
}

const LANG_BY_PREFIX: Record<string, TargetLanguage> = {
  de: "de",
  en: "en",
  es: "es",
  fr: "fr",
};

/**
 * Language a course belongs to. Catalog ids are prefixed (de-a1-cafe…);
 * personal roadmap courses ("mine-…") belong to the current target.
 */
export function courseLanguage(
  course: Course,
  currentTarget: TargetLanguage,
): TargetLanguage {
  return LANG_BY_PREFIX[course.id.split("-")[0]] ?? currentTarget;
}

export type LevelStatus = "complete" | "current" | "locked";

export interface LevelPathEntry {
  level: Level;
  name: string;
  courses: Course[];
  /** Playable lessons (= modules) across all courses at this level. */
  moduleCount: number;
  done: number;
  pct: number;
  status: LevelStatus;
  /** Satisfied by the declared starting level, not by finished lessons. */
  placement: boolean;
  unlocked: boolean;
  /** No content published for this level yet. */
  empty: boolean;
}

export function computeLevelPath(args: {
  language: TargetLanguage;
  declaredLevel: Level;
  courses: Course[];
  completed: string[];
}): LevelPathEntry[] {
  const { language, declaredLevel, courses, completed } = args;
  const doneSet = new Set(completed);
  const declaredIdx = levelIndex(declaredLevel);

  let chainOpen = true;
  return CEFR_LEVELS.map((level, i) => {
    const levelCourses = courses.filter(
      (c) =>
        courseLanguage(c, language) === language &&
        courseCefrLevel(c) === level,
    );
    let total = 0;
    let done = 0;
    for (const c of levelCourses) {
      total += c.modules.length;
      for (let idx = 0; idx < c.modules.length; idx++) {
        if (doneSet.has(lessonId(c.id, idx))) done += 1;
      }
    }
    const placement = i < declaredIdx;
    const lessonsComplete = total > 0 && done >= total;
    const unlocked = chainOpen;
    // Empty levels (nothing published) never block the chain.
    const satisfied = placement || lessonsComplete || total === 0;
    chainOpen = chainOpen && satisfied;

    const status: LevelStatus =
      placement || lessonsComplete ? "complete" : unlocked ? "current" : "locked";

    return {
      level,
      name: LEVEL_NAMES[level],
      courses: levelCourses,
      moduleCount: total,
      done,
      pct: total > 0 ? Math.round((done / total) * 100) : 0,
      status,
      placement,
      unlocked,
      empty: total === 0,
    };
  });
}

export function isCourseLocked(
  course: Course,
  pathByLanguage: Record<TargetLanguage, LevelPathEntry[]>,
  currentTarget: TargetLanguage,
): boolean {
  const lang = courseLanguage(course, currentTarget);
  const entry = pathByLanguage[lang]?.find(
    (e) => e.level === courseCefrLevel(course),
  );
  return entry ? !entry.unlocked : false;
}
