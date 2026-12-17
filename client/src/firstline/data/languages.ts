import type { TrackId } from "../lib/types";

// Plain-English notes on each starting point. None of these is presented as
// the best language: each one has a fair trade-off written next to it.

export interface LanguageInfo {
  id: TrackId;
  name: string;
  summary: string;
  goodFor: string;
  tradeOff: string;
  buildAfter: string;
  moveOnWhen: string;
  /** False when the resources repo has no entry specific to this language yet. */
  hasVerifiedResources: boolean;
  gapNote: string | null;
}

export const LANGUAGES: Record<TrackId, LanguageInfo> = {
  python: {
    id: "python",
    name: "Python",
    summary: "A readable language that many beginners start with.",
    goodFor: "AI and machine learning, data work, scripts that automate boring tasks, and a gentle first look at programming.",
    tradeOff: "It is not the fastest choice for games or very speed-critical software, and web pages in the browser need JavaScript.",
    buildAfter: "A calculator, a quiz game, a to-do list, a file organiser, or a small data script.",
    moveOnWhen: "When you can write small programs without looking up every line, add JavaScript for websites or C++ for speed.",
    hasVerifiedResources: true,
    gapNote: null,
  },
  javascript: {
    id: "javascript",
    name: "HTML, CSS and JavaScript",
    summary: "The three languages behind every website you use. You see results in a browser at once.",
    goodFor: "Websites, interactive pages, and the front end of web apps.",
    tradeOff: "Big projects can get messy without good habits, and browsers behave slightly differently from each other.",
    buildAfter: "A personal webpage, an interactive quiz, a small web app, or a page that talks to an online service.",
    moveOnWhen: "When you are comfortable making pages, add a server language such as Python, or go deeper into one framework.",
    hasVerifiedResources: true,
    gapNote: null,
  },
  cpp: {
    id: "cpp",
    name: "C++",
    summary: "A fast, powerful language used for games, systems and competitive programming.",
    goodFor: "Game engines such as Unreal, competitive programming, and programs where speed matters.",
    tradeOff: "It asks more of you early on, such as managing memory, so the first results take longer.",
    buildAfter: "A calculator, a number guessing game, a small game prototype, or a competitive programming problem.",
    moveOnWhen: "When you are comfortable with functions and loops, pick a game engine or a contest platform and build something real.",
    hasVerifiedResources: true,
    gapNote: null,
  },
  csharp: {
    id: "csharp",
    name: "C#",
    summary: "A clean, friendly language, most often used to make games in the Unity engine.",
    goodFor: "Unity games, desktop apps, and a smooth path from beginner to professional tools.",
    tradeOff: "It shines most inside its engine or platform, and it is less used for web pages.",
    buildAfter: "A simple game, a desktop app, or a tool for your own use.",
    moveOnWhen: "When you can build a small game or app end to end, go deeper into your engine or a larger project.",
    hasVerifiedResources: false,
    gapNote: "Our resource list does not have a C# or Unity course yet. Microsoft Learn is listed as a general official course site.",
  },
  c: {
    id: "c",
    name: "C",
    summary: "A small, close-to-the-hardware language that teaches how computers really work.",
    goodFor: "Microcontrollers, electronics, and understanding what happens under the hood.",
    tradeOff: "It is slower to build everyday apps in, and you handle more details yourself.",
    buildAfter: "A simple device program, a command-line tool, or a small program that reads sensors.",
    moveOnWhen: "When you are comfortable with C, learn C++ for larger projects, or pair it with hardware practice.",
    hasVerifiedResources: true,
    gapNote: "Our list has a C and C++ reference and a C++ example, but no C-only course yet.",
  },
  sql: {
    id: "sql",
    name: "SQL",
    summary: "The language for asking questions of data stored in tables.",
    goodFor: "Data analysis, reports, and working with databases.",
    tradeOff: "It is not a general-purpose language, so it is usually paired with Python or another language.",
    buildAfter: "A small report, a searchable list of records, or a question-and-answer tool for a spreadsheet.",
    moveOnWhen: "When you can answer real questions from a table, pair it with Python for analysis.",
    hasVerifiedResources: false,
    gapNote: "Our resource list does not have a SQL course yet. Microsoft Learn is listed as a general official course site.",
  },
};
