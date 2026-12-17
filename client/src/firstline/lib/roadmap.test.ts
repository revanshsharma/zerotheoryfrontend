import { describe, expect, it } from "vitest";
import { TRACKS } from "../data/tracks";
import {
  DEFAULT_PLAN_DAYS,
  MAX_PLAN_DAYS,
  MIN_PLAN_DAYS,
  buildRoadmap,
  clampPlanDays,
  minutesPerSession,
  sessionsPerWeek,
} from "./roadmap";

describe("clampPlanDays", () => {
  it("defaults to 30 days", () => {
    expect(clampPlanDays(undefined)).toBe(DEFAULT_PLAN_DAYS);
    expect(DEFAULT_PLAN_DAYS).toBe(30);
  });

  it("keeps values inside 7 to 90 days", () => {
    expect(clampPlanDays(1)).toBe(MIN_PLAN_DAYS);
    expect(clampPlanDays(500)).toBe(MAX_PLAN_DAYS);
    expect(clampPlanDays(14)).toBe(14);
    expect(clampPlanDays(60)).toBe(60);
  });

  it("falls back to the default for values that are not numbers", () => {
    expect(clampPlanDays(Number.NaN)).toBe(DEFAULT_PLAN_DAYS);
    expect(clampPlanDays(Number.POSITIVE_INFINITY)).toBe(DEFAULT_PLAN_DAYS);
  });

  it("rounds fractional days", () => {
    expect(clampPlanDays(14.6)).toBe(15);
  });
});

describe("sessionsPerWeek and minutesPerSession", () => {
  it("keeps sessions between 2 and 6 per week", () => {
    expect(sessionsPerWeek("under2")).toBe(2);
    expect(sessionsPerWeek("10plus")).toBe(6);
  });

  it("never schedules more sessions than days in the week", () => {
    expect(sessionsPerWeek("10plus", 3)).toBe(3);
  });

  it("keeps minutes between 20 and 90 and rounds to five", () => {
    const minutes = minutesPerSession("2to5", 3);
    expect(minutes % 5).toBe(0);
    expect(minutes).toBeGreaterThanOrEqual(20);
    expect(minutes).toBeLessThanOrEqual(90);
    expect(minutesPerSession("10plus", 1)).toBe(90);
    expect(minutesPerSession("under2", 6)).toBe(20);
  });
});

describe("buildRoadmap", () => {
  it("builds a 30-day plan with five weeks by default", () => {
    const plan = buildRoadmap({ track: "python" });
    expect(plan.totalDays).toBe(30);
    expect(plan.weeks).toHaveLength(5);
  });

  it("covers every day it promises and never goes past the end", () => {
    for (const days of [7, 14, 30, 60, 90]) {
      const plan = buildRoadmap({ track: "javascript", days, hours: "5to10" });
      const lastWeek = plan.weeks[plan.weeks.length - 1];
      expect(plan.weeks).toHaveLength(Math.ceil(days / 7));
      for (const week of plan.weeks) {
        for (const session of week.days) {
          expect(session.day).toBeGreaterThanOrEqual(1);
          expect(session.day).toBeLessThanOrEqual(days);
        }
      }
      expect(lastWeek.days.length).toBeGreaterThan(0);
    }
  });

  it("places sessions on distinct days within each week", () => {
    const plan = buildRoadmap({ track: "cpp", days: 30, hours: "10plus" });
    for (const week of plan.weeks) {
      const dayNumbers = week.days.map((s) => s.day);
      expect(new Set(dayNumbers).size).toBe(dayNumbers.length);
    }
  });

  it("follows the activity cycle Learn, Practice, Build, Practice, Build, Review", () => {
    const plan = buildRoadmap({ track: "python", days: 30, hours: "10plus" });
    const activities = plan.weeks[0].days.map((s) => s.activity);
    expect(activities.slice(0, 6)).toEqual(["Learn", "Practice", "Build", "Practice", "Build", "Review"]);
  });

  it("gives each week the theme from its track, in order", () => {
    const plan = buildRoadmap({ track: "sql", days: 28 });
    expect(plan.weeks.map((w) => w.title)).toEqual(TRACKS.sql.weeks.map((w) => w.title));
    expect(plan.weeks.every((w) => !w.repeatsTheme)).toBe(true);
  });

  it("repeats the last theme as keep building when the plan is longer than the track", () => {
    const themeCount = TRACKS.python.weeks.length;
    const plan = buildRoadmap({ track: "python", days: 90 });
    expect(plan.weeks).toHaveLength(13);
    const extra = plan.weeks.slice(themeCount);
    expect(extra.every((w) => w.repeatsTheme)).toBe(true);
    expect(extra[0].title).toBe(`${TRACKS.python.weeks[themeCount - 1].title}: keep building`);
  });

  it("uses fewer sessions for a lighter schedule", () => {
    const light = buildRoadmap({ track: "javascript", days: 30, hours: "under2" });
    const heavy = buildRoadmap({ track: "python", days: 30, hours: "10plus" });
    expect(light.sessionsPerWeek).toBeLessThan(heavy.sessionsPerWeek);
  });

  it("uses the same session length for every session of a plan", () => {
    const plan = buildRoadmap({ track: "javascript", days: 30, hours: "5to10" });
    for (const week of plan.weeks) {
      for (const session of week.days) {
        expect(session.minutes).toBe(plan.minutesPerSession);
      }
    }
  });

  it("gives every session a task that is not empty", () => {
    const plan = buildRoadmap({ track: "csharp", days: 30, hours: "2to5" });
    for (const week of plan.weeks) {
      for (const session of week.days) {
        expect(session.task.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("gives every week the resource ids from its theme", () => {
    const plan = buildRoadmap({ track: "c", days: 30 });
    plan.weeks.forEach((week, i) => {
      const theme = TRACKS.c.weeks[Math.min(i, TRACKS.c.weeks.length - 1)];
      expect(week.resourceIds).toEqual(theme.resourceIds);
    });
  });
});
