import type {
  Budget,
  Device,
  Experience,
  Goal,
  Hours,
  Interest,
  LearnerProfile,
  Role,
  Style,
} from "./types";

// The assessment conversation. It is a fixed, friendly sequence of questions,
// with a choice or a short free-text answer each time. Every step can be
// skipped unless it is required. Pure functions only.

export const MAX_TEXT_LENGTH = 300;

export type StepId =
  | "role"
  | "background"
  | "experience"
  | "interest"
  | "idea"
  | "goal"
  | "hours"
  | "style"
  | "device"
  | "budget";

export interface ChoiceOption<T extends string = string> {
  value: T;
  label: string;
}

export interface Step {
  id: StepId;
  question: string;
  kind: "choice" | "text";
  options: ChoiceOption[];
  optional: boolean;
}

export const STEPS: readonly Step[] = [
  {
    id: "role",
    question: "Hi, I am FirstLine. Let's find a good first step for you. What describes you best right now?",
    kind: "choice",
    optional: false,
    options: [
      { value: "student", label: "Student" },
      { value: "professional", label: "Working professional" },
      { value: "hobbyist", label: "Hobbyist" },
      { value: "entrepreneur", label: "Founder or business owner" },
      { value: "switcher", label: "Changing careers" },
      { value: "other", label: "Something else" },
    ],
  },
  {
    id: "background",
    question: "What do you do day to day, or study? One line is plenty, or you can skip this.",
    kind: "text",
    optional: true,
    options: [],
  },
  {
    id: "experience",
    question: "Have you written any code before? There are no wrong answers here.",
    kind: "choice",
    optional: false,
    options: [
      { value: "never", label: "Never" },
      { value: "tried", label: "I have tried a little" },
      { value: "comfortable", label: "I feel comfortable with some code" },
    ],
  },
  {
    id: "interest",
    question: "What would you love to make or work on? Pick the closest one.",
    kind: "choice",
    optional: false,
    options: [
      { value: "ai_ml", label: "AI and machine learning" },
      { value: "game", label: "Games" },
      { value: "web", label: "Websites and web apps" },
      { value: "cyber", label: "Cyber security" },
      { value: "robotics", label: "Robots and gadgets" },
      { value: "software", label: "Apps and general software" },
      { value: "data", label: "Data and spreadsheets" },
      { value: "competitive", label: "Competitive programming" },
      { value: "embedded", label: "Devices and microcontrollers" },
      { value: "explore", label: "Not sure yet" },
      { value: "other", label: "Something else" },
    ],
  },
  {
    id: "idea",
    question: "Describe the thing you have in mind in a sentence or two. Or skip it.",
    kind: "text",
    optional: true,
    options: [],
  },
  {
    id: "goal",
    question: "What is this learning for?",
    kind: "choice",
    optional: false,
    options: [
      { value: "career", label: "A new job or career" },
      { value: "academics", label: "School or university" },
      { value: "entrepreneurship", label: "My own business or product" },
      { value: "curiosity", label: "Curiosity and fun" },
      { value: "unsure", label: "I am not sure yet" },
    ],
  },
  {
    id: "hours",
    question: "How much time can you give it in a typical week?",
    kind: "choice",
    optional: false,
    options: [
      { value: "under2", label: "Under 2 hours" },
      { value: "2to5", label: "2 to 5 hours" },
      { value: "5to10", label: "5 to 10 hours" },
      { value: "10plus", label: "More than 10 hours" },
    ],
  },
  {
    id: "style",
    question: "How do you like to learn best?",
    kind: "choice",
    optional: false,
    options: [
      { value: "videos", label: "Watching videos" },
      { value: "reading", label: "Reading guides" },
      { value: "building", label: "Building things straight away" },
      { value: "mixed", label: "A mix of all three" },
    ],
  },
  {
    id: "device",
    question: "Which device will you mostly learn on?",
    kind: "choice",
    optional: false,
    options: [
      { value: "computer", label: "A computer" },
      { value: "phone", label: "A phone" },
      { value: "both", label: "Both" },
    ],
  },
  {
    id: "budget",
    question: "Are you looking for free resources only, or is a small budget fine?",
    kind: "choice",
    optional: false,
    options: [
      { value: "free", label: "Free only" },
      { value: "small", label: "A small budget is fine" },
      { value: "flexible", label: "I am flexible" },
    ],
  },
];

/** A short friendly line shown after some questions, to show progress. */
export function introAfter(stepIndex: number): string | null {
  if (stepIndex === 2) return "Thank you. That already helps a lot. Next, a few quick questions about you.";
  if (stepIndex === STEPS.length - 1) return "Thank you. I have what I need. I am building your plan now.";
  return null;
}

/** Removes control characters, collapses spaces and trims. Limits the length. */
export function sanitizeText(text: string): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_TEXT_LENGTH);
}

export type AnswerCheck = { ok: true; value: string | null } | { ok: false; message: string };

/**
 * Checks an answer for a step. `value` is null when the learner skipped.
 * Choice answers must match one of the options. Text answers are cleaned up.
 */
export function checkAnswer(step: Step, value: string | null): AnswerCheck {
  if (value === null) {
    return step.optional ? { ok: true, value: null } : { ok: false, message: "This question needs an answer. Pick one of the options." };
  }
  if (step.kind === "choice") {
    const match = step.options.find((option) => option.value === value);
    return match ? { ok: true, value } : { ok: false, message: "Please pick one of the options shown." };
  }
  const cleaned = sanitizeText(value);
  if (cleaned.length === 0) {
    return step.optional ? { ok: true, value: null } : { ok: false, message: "Please write a few words, or skip this one." };
  }
  return { ok: true, value: cleaned };
}

/** Returns a new profile with one answer stored. Invalid answers leave the profile unchanged. */
export function applyAnswer(profile: LearnerProfile, stepId: StepId, value: string | null): LearnerProfile {
  const step = STEPS.find((s) => s.id === stepId);
  if (!step) return profile;
  const check = checkAnswer(step, value);
  if (!check.ok) return profile;
  const next: LearnerProfile = { ...profile };
  switch (stepId) {
    case "role":
      next.role = check.value as Role;
      break;
    case "background":
      if (check.value === null) delete next.background;
      else next.background = check.value;
      break;
    case "experience":
      next.experience = check.value as Experience;
      break;
    case "interest":
      next.interest = check.value as Interest;
      break;
    case "idea":
      if (check.value === null) delete next.idea;
      else next.idea = check.value;
      break;
    case "goal":
      next.goal = check.value as Goal;
      break;
    case "hours":
      next.hours = check.value as Hours;
      break;
    case "style":
      next.style = check.value as Style;
      break;
    case "device":
      next.device = check.value as Device;
      break;
    case "budget":
      next.budget = check.value as Budget;
      break;
  }
  return next;
}

/** The label to show in the chat for a stored answer. */
export function answerLabel(step: Step, value: string | null): string {
  if (value === null) return "Skipped";
  if (step.kind === "text") return value;
  return step.options.find((option) => option.value === value)?.label ?? value;
}

export function isComplete(stepIndex: number): boolean {
  return stepIndex >= STEPS.length;
}
