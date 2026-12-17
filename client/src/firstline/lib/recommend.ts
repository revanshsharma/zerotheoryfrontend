import { LANGUAGES } from "../data/languages";
import type {
  Interest,
  LearnerProfile,
  Recommendation,
  RecommendationAlternative,
  TrackId,
} from "./types";

// Recommendation logic. Intention comes first: the interest decides the
// starting point, and popularity is never used as a tie-breaker.
// Pure functions only, so every rule can be tested.

interface InterestRule {
  primary: TrackId;
  alternatives: { id: TrackId; reason: string }[];
  reason: string;
}

const RULES: Record<Exclude<Interest, "explore" | "other">, InterestRule> = {
  ai_ml: {
    primary: "python",
    reason: "AI and machine learning work is built mostly with Python, and its libraries are the usual starting point.",
    alternatives: [
      { id: "javascript", reason: "Useful if you later want AI features inside a website." },
      { id: "cpp", reason: "Used under the hood by many AI tools, for speed, once the basics are solid." },
    ],
  },
  game: {
    primary: "csharp",
    reason: "Game making is a good fit for C#, especially with the Unity engine.",
    alternatives: [
      { id: "cpp", reason: "The language of the Unreal engine and many fast, large games." },
      { id: "python", reason: "A gentle way to learn logic with small text games before you pick an engine." },
    ],
  },
  web: {
    primary: "javascript",
    reason: "Websites run on HTML, CSS and JavaScript, and you see your results in the browser at once.",
    alternatives: [
      { id: "python", reason: "Good for the server side of a website, once the front end feels comfortable." },
    ],
  },
  cyber: {
    primary: "python",
    reason: "Security work leans on Python for scripts, automation and understanding how data moves.",
    alternatives: [
      { id: "c", reason: "Shows how memory and low-level code work, which many security topics depend on." },
      { id: "cpp", reason: "Common in security tools and low-level analysis." },
    ],
  },
  robotics: {
    primary: "python",
    reason: "Robotics projects often start in Python, with simple scripts that read sensors and move parts.",
    alternatives: [
      { id: "cpp", reason: "Common for faster control code on real robots." },
      { id: "c", reason: "Close to the hardware, used on many microcontrollers." },
    ],
  },
  software: {
    primary: "python",
    reason: "Python is readable and forgiving, so you can focus on the ideas of building software.",
    alternatives: [
      { id: "javascript", reason: "A strong choice if you want to build things people use in a browser." },
      { id: "cpp", reason: "A good choice if you want to learn how software works close to the machine." },
    ],
  },
  data: {
    primary: "python",
    reason: "Data work is usually done in Python, with libraries for cleaning and charting data.",
    alternatives: [
      { id: "sql", reason: "The language for asking questions of data stored in tables." },
      { id: "javascript", reason: "Useful for charts and dashboards that run in a browser." },
    ],
  },
  competitive: {
    primary: "python",
    reason: "Python is quick to write, which helps a lot when you are learning problem-solving.",
    alternatives: [
      { id: "cpp", reason: "The usual language of contests, because it runs fast." },
    ],
  },
  embedded: {
    primary: "c",
    reason: "Small devices and microcontrollers are usually programmed in C.",
    alternatives: [
      { id: "cpp", reason: "Used for larger embedded projects and more modern code." },
      { id: "python", reason: "Several boards support Python, which is a gentler first step." },
    ],
  },
};

const EXPLORE_ALTERNATIVES: { id: TrackId; reason: string }[] = [
  { id: "javascript", reason: "Shows results at once in a browser, so it is good for early wins." },
  { id: "cpp", reason: "Teaches how programs work close to the machine." },
  { id: "csharp", reason: "A friendly path into game making and desktop apps." },
];

const KEYWORDS: { interest: Exclude<Interest, "explore" | "other">; words: string[] }[] = [
  { interest: "game", words: ["game", "games", "unity", "unreal", "gaming", "minecraft", "roblox"] },
  { interest: "ai_ml", words: ["ai", "machine learning", "ml", "neural", "chatbot", "deep learning", "llm"] },
  { interest: "web", words: ["website", "web", "html", "css", "frontend", "front end", "browser", "app"] },
  { interest: "cyber", words: ["cyber", "security", "hacking", "hacker", "ctf", "penetration", "malware"] },
  { interest: "robotics", words: ["robot", "robotics", "drone", "arduino", "raspberry"] },
  { interest: "embedded", words: ["embedded", "microcontroller", "firmware", "circuit", "sensor"] },
  { interest: "data", words: ["data", "spreadsheet", "analytics", "dashboard", "statistics", "database"] },
  { interest: "competitive", words: ["competitive", "contest", "leetcode", "olympiad", "algorithm", "algorithms"] },
  { interest: "software", words: ["software", "program", "programming", "tool", "automation", "script"] },
];

/** Finds a likely interest from free text. Returns undefined when nothing matches. */
export function interestFromText(text: string | undefined): Interest | undefined {
  if (!text) return undefined;
  const normalised = ` ${text.toLowerCase().replace(/[^a-z0-9+#]+/g, " ").trim()} `;
  for (const { interest, words } of KEYWORDS) {
    if (words.some((word) => normalised.includes(` ${word} `))) return interest;
  }
  return undefined;
}

/**
 * Picks the interest to act on. A direct chip choice wins. When the learner
 * picked "explore" or "other", the free-text idea can still name an interest.
 */
export function resolveInterest(profile: LearnerProfile): Interest {
  if (profile.interest && profile.interest !== "explore" && profile.interest !== "other") {
    return profile.interest;
  }
  return interestFromText(profile.idea) ?? interestFromText(profile.background) ?? profile.interest ?? "explore";
}

function tradeOffFor(id: TrackId): string {
  return LANGUAGES[id].tradeOff;
}

function altsFor(rule: InterestRule): RecommendationAlternative[] {
  return rule.alternatives.map((alt) => ({ id: alt.id, reason: alt.reason, tradeOff: tradeOffFor(alt.id) }));
}

/** Builds the recommendation from a learner profile. Pure and deterministic. */
export function recommend(profile: LearnerProfile): Recommendation {
  const interest = resolveInterest(profile);

  if (interest === "explore" || interest === "other") {
    const primary: TrackId = "python";
    return {
      mode: "explore",
      interest,
      primary,
      reasons: [
        "You are still exploring, so we start with the gentlest first step.",
        "Python lets you see results quickly with very little setup.",
        "You can switch after two weeks if another path calls to you more.",
      ],
      alternatives: EXPLORE_ALTERNATIVES.map((alt) => ({ ...alt, tradeOff: tradeOffFor(alt.id) })),
    };
  }

  const rule = RULES[interest];
  const reasons: string[] = [rule.reason];

  if (interest === "game" && profile.idea && /unreal/i.test(profile.idea)) {
    reasons.push("You mentioned Unreal, which is built around C++, so C++ is the closer match.");
    return {
      mode: "direct",
      interest,
      primary: "cpp",
      reasons,
      alternatives: [
        { id: "csharp", reason: "Still a friendly choice if you later try Unity.", tradeOff: tradeOffFor("csharp") },
        { id: "python", reason: "A gentle way to learn logic before you pick an engine.", tradeOff: tradeOffFor("python") },
      ],
    };
  }

  if (interest === "competitive") {
    const primary: TrackId = profile.experience === "comfortable" ? "cpp" : "python";
    if (primary === "cpp") {
      reasons.push("You already feel comfortable with programming, so C++ speed will pay off in contests.");
      return {
        mode: "direct",
        interest,
        primary,
        reasons,
        alternatives: [{ id: "python", reason: "Quick to write while you build problem-solving habits.", tradeOff: tradeOffFor("python") }],
      };
    }
    reasons.push("Starting with Python keeps the early problems easy to write, so the ideas come first.");
    return {
      mode: "direct",
      interest,
      primary,
      reasons,
      alternatives: [{ id: "cpp", reason: "The usual language of contests once you want more speed.", tradeOff: tradeOffFor("cpp") }],
    };
  }

  if (profile.experience === "never" && rule.primary !== "python" && rule.primary !== "javascript") {
    reasons.push("Starting from zero is fine here, though the first weeks will take a little more patience.");
  }

  return {
    mode: "direct",
    interest,
    primary: rule.primary,
    reasons,
    alternatives: altsFor(rule),
  };
}
