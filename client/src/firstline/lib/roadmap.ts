import { MINI_PROJECTS, TRACKS, type TrackWeek } from "../data/tracks";
import type { ActivityKind, Hours, TrackId } from "./types";

// The roadmap generator. Pure functions only. The default plan is 30 days,
// and the learner can pick a length within the limits below.

export const DEFAULT_PLAN_DAYS = 30;
export const MIN_PLAN_DAYS = 7;
export const MAX_PLAN_DAYS = 90;

const HOURS_PER_WEEK: Record<Hours, number> = {
  under2: 1.5,
  "2to5": 3.5,
  "5to10": 7.5,
  "10plus": 12,
};

const ACTIVITY_CYCLE: ActivityKind[] = ["Learn", "Practice", "Build", "Practice", "Build", "Review"];

export interface DaySession {
  day: number;
  activity: ActivityKind;
  minutes: number;
  task: string;
}

export interface RoadmapWeek {
  week: number;
  title: string;
  objective: string;
  milestone: string;
  checkpoint: string;
  exercises: string[];
  resourceIds: string[];
  miniProjectId: string | null;
  /** True when the week reuses the last theme because the plan is longer than the track. */
  repeatsTheme: boolean;
  days: DaySession[];
}

export interface Roadmap {
  track: TrackId;
  totalDays: number;
  weeks: RoadmapWeek[];
  sessionsPerWeek: number;
  minutesPerSession: number;
}

/** Keeps a requested plan length inside the supported range. Non-numbers fall back to the default. */
export function clampPlanDays(days: number | undefined): number {
  if (days === undefined || !Number.isFinite(days)) return DEFAULT_PLAN_DAYS;
  return Math.min(MAX_PLAN_DAYS, Math.max(MIN_PLAN_DAYS, Math.round(days)));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Study sessions per week, from the hours the learner has free. */
export function sessionsPerWeek(hours: Hours | undefined, daysInWeek = 7): number {
  const weeklyHours = HOURS_PER_WEEK[hours ?? "2to5"];
  return Math.min(daysInWeek, clamp(Math.round(weeklyHours), 2, 6));
}

/** Minutes per session, rounded to the nearest five and kept between 20 and 90. */
export function minutesPerSession(hours: Hours | undefined, sessions: number): number {
  const weeklyHours = HOURS_PER_WEEK[hours ?? "2to5"];
  const raw = Math.round((weeklyHours * 60) / Math.max(1, sessions) / 5) * 5;
  return clamp(raw, 20, 90);
}

function weekTask(week: TrackWeek, activity: ActivityKind, sessionIndex: number): string {
  if (activity === "Learn") return week.objective;
  if (activity === "Practice") return week.exercises[sessionIndex % week.exercises.length];
  if (activity === "Build") {
    const project = week.miniProjectId ? MINI_PROJECTS[week.miniProjectId] : undefined;
    return project ? `Work on: ${project.name}. First goal: ${project.firstVersion}` : week.milestone;
  }
  return week.checkpoint;
}

export interface RoadmapOptions {
  track: TrackId;
  hours?: Hours;
  days?: number;
}

/** Builds the day-by-day plan for a track. */
export function buildRoadmap({ track, hours, days }: RoadmapOptions): Roadmap {
  const totalDays = clampPlanDays(days);
  const themes = TRACKS[track].weeks;
  const weekCount = Math.ceil(totalDays / 7);
  const weeks: RoadmapWeek[] = [];
  let sessionsBase = 0;
  let minutesBase = 0;

  for (let w = 0; w < weekCount; w++) {
    const firstDay = w * 7 + 1;
    const lastDay = Math.min(totalDays, firstDay + 6);
    const daysInWeek = lastDay - firstDay + 1;
    // Session length is set by the full-week schedule, so every session in the
    // plan has the same length. A short final week just has fewer sessions.
    const sessions = Math.min(daysInWeek, sessionsPerWeek(hours));
    const minutes = minutesPerSession(hours, sessionsPerWeek(hours));
    if (w === 0) {
      sessionsBase = sessions;
      minutesBase = minutes;
    }

    const repeatsTheme = w >= themes.length;
    const theme: TrackWeek = repeatsTheme ? themes[themes.length - 1] : themes[w];
    const title = repeatsTheme ? `${theme.title}: keep building` : theme.title;

    const days: DaySession[] = [];
    for (let s = 0; s < sessions; s++) {
      const activity = ACTIVITY_CYCLE[s % ACTIVITY_CYCLE.length];
      // Spread sessions evenly across the days of the week.
      const offset = sessions === 1 ? 0 : Math.round((s * (daysInWeek - 1)) / (sessions - 1));
      days.push({
        day: firstDay + offset,
        activity,
        minutes,
        task: weekTask(theme, activity, s),
      });
    }

    weeks.push({
      week: w + 1,
      title,
      objective: theme.objective,
      milestone: theme.milestone,
      checkpoint: theme.checkpoint,
      exercises: theme.exercises,
      resourceIds: theme.resourceIds,
      miniProjectId: theme.miniProjectId,
      repeatsTheme,
      days,
    });
  }

  return {
    track,
    totalDays,
    weeks,
    sessionsPerWeek: sessionsBase,
    minutesPerSession: minutesBase,
  };
}
