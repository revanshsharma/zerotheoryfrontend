// The server side of the FirstLine live chat. Pure logic plus one call to the
// model through an injected function, so every rule can be tested with a stub.
//
// Rules enforced here, whatever the browser sends:
// - Input is checked: shape, number of messages, length of each message, and the
//   answers already known. Bad input gets a plain English message, not a crash.
// - The model is told to recommend only resources from the verified list, and
//   any web address in its reply that is not on that list is removed.
// - Vendor and model names are replaced, so the member only ever sees FirstLine's assistant.
// - The model's reply must be the JSON shape we asked for, or the turn counts as unavailable.
// - Nothing is stored. Each request carries the conversation it needs.

import {
  MAX_TEXT_LENGTH,
  STEPS,
  applyAnswer,
  checkAnswer,
} from "../../client/src/firstline/lib/conversation";
import { RESOURCES, type ResourceEntry } from "../../client/src/firstline/data/resources";
import type { LearnerProfile } from "../../client/src/firstline/lib/types";
import type { LiveMessage, LiveResponse } from "../../shared/firstline";

export const MAX_MESSAGES = 20;
export const MAX_CONVERSATION_CHARS = 6000;
export const MAX_BOT_TEXT_LENGTH = 600;
export const MAX_REPLY_LENGTH = 600;
export const MODEL_TIMEOUT_MS = 20000;
export const MAX_OUTPUT_TOKENS = 600;

const OPENING_INSTRUCTION =
  "The person has just opened FirstLine. Start the conversation as described in your instructions.";

/** One turn of the conversation as the model sees it. */
export interface ModelTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ModelRequest {
  system: string;
  turns: ModelTurn[];
  maxOutputTokens: number;
  signal: AbortSignal;
}

/**
 * The one place the model is called. It receives the request and resolves with the
 * model's raw text, which must be the JSON shape described in buildSystemPrompt.
 */
export type ModelCall = (request: ModelRequest) => Promise<string>;

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; message: string };

export interface ChatInput {
  messages: LiveMessage[];
  profile: LearnerProfile;
}

export interface AssistantTurn {
  reply: string;
  ready: boolean;
  profile: LearnerProfile;
}

function fail(message: string): { ok: false; message: string } {
  return { ok: false, message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Removes control characters, collapses spaces, trims and limits the length. */
export function cleanText(text: string, max: number): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

/**
 * Checks the answers already known. Each value must be a valid answer for its
 * question. Unknown keys are ignored.
 */
export function validateProfile(raw: unknown): ValidationResult<LearnerProfile> {
  if (raw === undefined) return { ok: true, value: {} };
  if (!isRecord(raw)) return fail("Your earlier answers were not in the right form.");
  let profile: LearnerProfile = {};
  for (const step of STEPS) {
    const value = raw[step.id];
    if (value === undefined) continue;
    if (typeof value !== "string") return fail("Your earlier answers were not in the right form.");
    if (value.length > MAX_TEXT_LENGTH) return fail("Please keep each answer under 300 characters.");
    const check = checkAnswer(step, value);
    if (!check.ok) return fail("Your earlier answers were not in the right form.");
    profile = applyAnswer(profile, step.id, value);
  }
  return { ok: true, value: profile };
}

/** Keeps only the valid answers from the model's output. Invalid ones are dropped. */
export function keepValidAnswers(raw: unknown): LearnerProfile {
  if (!isRecord(raw)) return {};
  let profile: LearnerProfile = {};
  for (const step of STEPS) {
    const value = raw[step.id];
    if (typeof value !== "string" || value.length > MAX_TEXT_LENGTH) continue;
    profile = applyAnswer(profile, step.id, value);
  }
  return profile;
}

/** Checks the whole request body from the browser. */
export function validateChatInput(body: unknown): ValidationResult<ChatInput> {
  if (!isRecord(body)) return fail("Please send your message again.");
  const rawMessages = body.messages ?? [];
  if (!Array.isArray(rawMessages)) return fail("Please send your message again.");
  if (rawMessages.length > MAX_MESSAGES) return fail("This conversation is too long. Please start again.");

  const messages: LiveMessage[] = [];
  let total = 0;
  for (const item of rawMessages) {
    if (!isRecord(item) || typeof item.text !== "string") return fail("That message was not in the right form.");
    if (item.from !== "user" && item.from !== "bot") return fail("That message was not in the right form.");

    if (item.from === "user") {
      if (item.text.length > MAX_TEXT_LENGTH) return fail("Please keep each message under 300 characters.");
      const text = cleanText(item.text, MAX_TEXT_LENGTH);
      if (text.length === 0) return fail("Please write a few words.");
      messages.push({ from: "user", text });
      total += text.length;
    } else {
      const text = cleanText(item.text, MAX_BOT_TEXT_LENGTH);
      if (text.length === 0) continue;
      messages.push({ from: "bot", text });
      total += text.length;
    }
  }

  if (total > MAX_CONVERSATION_CHARS) return fail("This conversation is too long. Please start again.");
  if (messages.length > 0 && messages[messages.length - 1].from !== "user") {
    return fail("Please write your answer before sending.");
  }

  const profile = validateProfile(body.profile);
  if (!profile.ok) return profile;
  return { ok: true, value: { messages, profile: profile.value } };
}

// Web addresses in the reply. The last character must not be punctuation, so a full stop after a link is not part of it.
const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>]*[^\s<>.,;:!?)\]]/gi;
const VENDOR_PATTERN = /\b(claude|anthropic|openai|chatgpt|gpt|gemini|llama|mistral)\b/gi;

/**
 * Removes any web address that is not in the verified list, and replaces vendor or
 * model names with the assistant's own name.
 */
export function guardReply(text: string, allowedUrls: ReadonlySet<string>): string {
  return text
    .replace(URL_PATTERN, (url) => (allowedUrls.has(url) ? url : ""))
    .replace(VENDOR_PATTERN, "FirstLine's assistant")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Reads the model's raw text. It must hold one JSON object with a reply. Returns null
 * when the text cannot be used.
 */
export function parseModelOutput(raw: string, allowedUrls: ReadonlySet<string>): AssistantTurn | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;

  let data: unknown;
  try {
    data = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!isRecord(data) || typeof data.reply !== "string") return null;

  const reply = cleanText(guardReply(data.reply, allowedUrls), MAX_REPLY_LENGTH);
  if (reply.length === 0) return null;

  return {
    reply,
    ready: data.ready === true,
    profile: keepValidAnswers(data.profile),
  };
}

/** The instructions for the model. Resources come only from the verified list. */
export function buildSystemPrompt(resources: readonly ResourceEntry[], known: LearnerProfile): string {
  const resourceLines = resources.map((entry) => `- ${entry.title}: ${entry.url} (${entry.note})`).join("\n");
  const knownLine = Object.keys(known).length > 0 ? JSON.stringify(known) : "nothing yet";

  return [
    "You are FirstLine's assistant, a friendly guide for complete beginners at ZeroTheory.",
    "Refer to yourself only as FirstLine's assistant. Never name any AI company, model or technology.",
    "",
    "Your job is a short, natural conversation in plain English. Ask one or two questions at a time.",
    "Learn, gently: what the person does or studies, whether they have written code before, what they want to make,",
    "why they want to learn, roughly how many hours a week they have, how they like to learn, which device they use,",
    "and whether they want free resources or can spend a little. Do not ask for names, contact details, locations or ages.",
    "Skip any question the person has already answered. Reflect back what you heard in a few words, so they feel heard.",
    "",
    "Tone: friendly and patient. Never make the person feel unintelligent. Avoid jargon. Keep sentences short.",
    "Do not force a career path. Do not pressure the person.",
    "",
    "Do not recommend a programming language, do not rank languages and do not say which one is best.",
    "A separate step makes that choice from the answers. You may say what the person has told you.",
    "",
    "Only recommend resources from this list. Mention a resource by its title, and never write a web address yourself.",
    "If none of the list fits, do not mention resources at all.",
    "Resource list:",
    resourceLines,
    "",
    `Already learned: ${knownLine}`,
    "",
    "Allowed values for the profile fields:",
    "role: student, professional, hobbyist, entrepreneur, switcher, other",
    "background: a short line in the person's words",
    "experience: never, tried, comfortable",
    "interest: ai_ml, game, web, cyber, robotics, software, data, competitive, embedded, explore, other",
    "idea: a short line in the person's words",
    "goal: career, academics, entrepreneurship, curiosity, unsure",
    "hours: under2, 2to5, 5to10, 10plus",
    "style: videos, reading, building, mixed",
    "device: computer, phone, both",
    "budget: free, small, flexible",
    "",
    "Reply with only one JSON object, and nothing else, in this shape:",
    '{"reply": "what you say next, in plain English", "ready": false, "profile": {"interest": "web"}}',
    "Set ready to true only when you know enough to suggest a plan. Put only the profile fields you have actually learned.",
    "Leave out any field you are not sure about.",
  ].join("\n");
}

/** Turns the stored conversation into the turns the model needs, starting with the person. */
export function toModelTurns(messages: readonly LiveMessage[]): ModelTurn[] {
  const turns: ModelTurn[] = [];
  const push = (role: ModelTurn["role"], content: string) => {
    const last = turns[turns.length - 1];
    if (last && last.role === role) last.content = `${last.content}\n${content}`;
    else turns.push({ role, content });
  };
  if (messages.length === 0 || messages[0].from !== "user") push("user", OPENING_INSTRUCTION);
  for (const message of messages) push(message.from === "user" ? "user" : "assistant", message.text);
  return turns;
}

export interface ChatDeps {
  /** The connected model call, or null when the assistant is not connected. */
  model: ModelCall | null;
  resources?: readonly ResourceEntry[];
  timeoutMs?: number;
}

export interface ChatReply {
  status: number;
  body: LiveResponse;
}

const UNAVAILABLE: ChatReply = { status: 502, body: { status: "unavailable" } };

function withTimeout<T>(promise: Promise<T>, ms: number, controller: AbortController): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error("timeout"));
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** Handles one request from the browser. Never throws. */
export async function handleChat(body: unknown, deps: ChatDeps): Promise<ChatReply> {
  const input = validateChatInput(body);
  if (!input.ok) return { status: 400, body: { status: "invalid", message: input.message } };
  if (!deps.model) return { status: 503, body: { status: "unavailable" } };

  const resources = deps.resources ?? RESOURCES;
  const allowedUrls = new Set(resources.map((entry) => entry.url));
  const controller = new AbortController();

  try {
    const raw = await withTimeout(
      deps.model({
        system: buildSystemPrompt(resources, input.value.profile),
        turns: toModelTurns(input.value.messages),
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        signal: controller.signal,
      }),
      deps.timeoutMs ?? MODEL_TIMEOUT_MS,
      controller,
    );
    const turn = parseModelOutput(raw, allowedUrls);
    if (!turn) {
      console.warn("FirstLine assistant: reply could not be used");
      return UNAVAILABLE;
    }
    return {
      status: 200,
      body: { status: "ok", reply: turn.reply, ready: turn.ready, profile: turn.profile as Record<string, string> },
    };
  } catch {
    // Logged without any message text or key, so nothing private reaches the logs.
    console.warn("FirstLine assistant: call did not complete");
    return UNAVAILABLE;
  }
}
