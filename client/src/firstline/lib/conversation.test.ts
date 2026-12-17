import { describe, expect, it } from "vitest";
import {
  MAX_TEXT_LENGTH,
  STEPS,
  answerLabel,
  applyAnswer,
  checkAnswer,
  introAfter,
  isComplete,
  sanitizeText,
} from "./conversation";
import { recommend } from "./recommend";
import type { LearnerProfile } from "./types";

const stepById = (id: (typeof STEPS)[number]["id"]) => {
  const step = STEPS.find((s) => s.id === id);
  if (!step) throw new Error(`missing step ${id}`);
  return step;
};

describe("assessment steps", () => {
  it("has unique step ids", () => {
    const ids = STEPS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every choice step at least two options", () => {
    for (const step of STEPS.filter((s) => s.kind === "choice")) {
      expect(step.options.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("only allows skipping on free-text steps", () => {
    const skippable = STEPS.filter((s) => s.optional).map((s) => s.id);
    expect(skippable).toEqual(["background", "idea"]);
  });

  it("shows a progress line after question three", () => {
    expect(introAfter(2)).toMatch(/Thank you/);
    expect(introAfter(0)).toBeNull();
  });
});

describe("sanitizeText", () => {
  it("trims, collapses spaces and removes control characters", () => {
    expect(sanitizeText("  hello \u0007   world \n ")).toBe("hello world");
  });

  it("limits the length", () => {
    expect(sanitizeText("a".repeat(MAX_TEXT_LENGTH + 50))).toHaveLength(MAX_TEXT_LENGTH);
  });
});

describe("checkAnswer", () => {
  it("rejects a skipped required question", () => {
    expect(checkAnswer(stepById("role"), null).ok).toBe(false);
  });

  it("accepts a skipped optional question", () => {
    expect(checkAnswer(stepById("idea"), null)).toEqual({ ok: true, value: null });
  });

  it("rejects a choice that is not on the list", () => {
    expect(checkAnswer(stepById("interest"), "rocket-science").ok).toBe(false);
  });

  it("accepts a valid choice", () => {
    expect(checkAnswer(stepById("interest"), "game")).toEqual({ ok: true, value: "game" });
  });

  it("treats blank free text as a skip for optional steps", () => {
    expect(checkAnswer(stepById("background"), "   ")).toEqual({ ok: true, value: null });
    expect(checkAnswer(stepById("background"), "   ").ok).toBe(true);
  });
});

describe("applyAnswer", () => {
  it("stores a choice answer on the profile", () => {
    const profile = applyAnswer({}, "experience", "tried");
    expect(profile.experience).toBe("tried");
  });

  it("leaves the profile unchanged for an invalid answer", () => {
    const start = { role: "student" as const };
    expect(applyAnswer(start, "experience", "expert")).toEqual(start);
  });

  it("does not mutate the input profile", () => {
    const start = { role: "student" as const };
    applyAnswer(start, "goal", "career");
    expect(start).toEqual({ role: "student" });
  });

  it("removes a skipped text answer", () => {
    const start = { idea: "old idea" };
    expect(applyAnswer(start, "idea", null)).toEqual({});
  });

  it("feeds the recommendation after a full set of answers", () => {
    let profile: LearnerProfile = {};
    profile = applyAnswer(profile, "role", "student");
    profile = applyAnswer(profile, "background", null);
    profile = applyAnswer(profile, "experience", "never");
    profile = applyAnswer(profile, "interest", "web");
    profile = applyAnswer(profile, "idea", "a page for my band");
    profile = applyAnswer(profile, "goal", "curiosity");
    profile = applyAnswer(profile, "hours", "5to10");
    profile = applyAnswer(profile, "style", "building");
    profile = applyAnswer(profile, "device", "computer");
    profile = applyAnswer(profile, "budget", "free");
    expect(isComplete(STEPS.length)).toBe(true);
    expect(recommend(profile).primary).toBe("javascript");
  });
});

describe("answerLabel", () => {
  it("shows the option label for a choice", () => {
    expect(answerLabel(stepById("interest"), "ai_ml")).toBe("AI and machine learning");
  });

  it("shows the typed text for a free-text answer", () => {
    expect(answerLabel(stepById("idea"), "a racing game")).toBe("a racing game");
  });

  it("shows Skipped when nothing was given", () => {
    expect(answerLabel(stepById("idea"), null)).toBe("Skipped");
  });
});
