import { describe, expect, it } from "vitest";
import { interestFromText, recommend, resolveInterest } from "./recommend";

describe("resolveInterest", () => {
  it("uses a direct interest chip", () => {
    expect(resolveInterest({ interest: "web" })).toBe("web");
  });

  it("uses the free-text idea when the chip is explore", () => {
    expect(resolveInterest({ interest: "explore", idea: "I want to build a chatbot" })).toBe("ai_ml");
  });

  it("uses the free-text idea when the chip is other", () => {
    expect(resolveInterest({ interest: "other", idea: "a small robot for my desk" })).toBe("robotics");
  });

  it("falls back to explore when nothing is known", () => {
    expect(resolveInterest({})).toBe("explore");
  });
});

describe("interestFromText", () => {
  it("matches whole words only", () => {
    expect(interestFromText("I like maintaining my garden")).toBeUndefined();
    expect(interestFromText("I want to learn AI")).toBe("ai_ml");
  });

  it("ignores case and punctuation", () => {
    expect(interestFromText("Make a GAME, please!")).toBe("game");
  });

  it("returns undefined for empty text", () => {
    expect(interestFromText("")).toBeUndefined();
    expect(interestFromText(undefined)).toBeUndefined();
  });
});

describe("recommend", () => {
  it("recommends Python for AI and machine learning", () => {
    const result = recommend({ interest: "ai_ml" });
    expect(result.mode).toBe("direct");
    expect(result.primary).toBe("python");
    expect(result.alternatives.map((a) => a.id)).toEqual(["javascript", "cpp"]);
  });

  it("recommends C# for games by default", () => {
    expect(recommend({ interest: "game" }).primary).toBe("csharp");
  });

  it("recommends C++ for games that mention Unreal", () => {
    const result = recommend({ interest: "game", idea: "a racing game in Unreal" });
    expect(result.primary).toBe("cpp");
    expect(result.reasons.join(" ")).toMatch(/Unreal/);
  });

  it("recommends JavaScript for web work", () => {
    expect(recommend({ interest: "web" }).primary).toBe("javascript");
  });

  it("recommends C for embedded work", () => {
    expect(recommend({ interest: "embedded" }).primary).toBe("c");
  });

  it("recommends SQL as an alternative for data work", () => {
    const result = recommend({ interest: "data" });
    expect(result.primary).toBe("python");
    expect(result.alternatives.map((a) => a.id)).toContain("sql");
  });

  it("starts competitive learners in C++ only when they are comfortable", () => {
    expect(recommend({ interest: "competitive", experience: "comfortable" }).primary).toBe("cpp");
    expect(recommend({ interest: "competitive", experience: "never" }).primary).toBe("python");
    expect(recommend({ interest: "competitive" }).primary).toBe("python");
  });

  it("uses explore mode with Python when the learner is unsure", () => {
    const result = recommend({ interest: "explore" });
    expect(result.mode).toBe("explore");
    expect(result.primary).toBe("python");
    expect(result.alternatives.length).toBeGreaterThan(0);
  });

  it("never returns an alternative equal to the primary choice", () => {
    const interests = ["ai_ml", "game", "web", "cyber", "robotics", "software", "data", "competitive", "embedded", "explore", "other"] as const;
    for (const interest of interests) {
      const result = recommend({ interest });
      for (const alt of result.alternatives) {
        expect(alt.id).not.toBe(result.primary);
      }
    }
  });

  it("gives every alternative a trade-off in plain text", () => {
    const result = recommend({ interest: "software" });
    for (const alt of result.alternatives) {
      expect(alt.tradeOff.length).toBeGreaterThan(10);
      expect(alt.reason.length).toBeGreaterThan(10);
    }
  });

  it("does not use popularity: the same interest always gives the same primary", () => {
    const a = recommend({ interest: "game", role: "student", budget: "free" });
    const b = recommend({ interest: "game", role: "professional", budget: "flexible" });
    expect(a.primary).toBe(b.primary);
  });
});
