import type { LiveRequest } from "@shared/firstline";
import { STEPS } from "./conversation";
import type { LearnerProfile } from "./types";

// Browser side of the live chat. Pure apart from one fetch call, which can be replaced in tests.

export const LIVE_CHAT_PATH = "/api/firstline/chat";

export type LiveTurnResult =
  | { kind: "ok"; reply: string; ready: boolean; profile: LearnerProfile }
  | { kind: "invalid"; message: string }
  | { kind: "unavailable" };

/** Reads the server's answer. Anything that is not a known shape counts as unavailable. */
export function parseLiveResponse(data: unknown): LiveTurnResult {
  if (typeof data !== "object" || data === null) return { kind: "unavailable" };
  const record = data as Record<string, unknown>;
  if (record.status === "ok" && typeof record.reply === "string") {
    const profile =
      typeof record.profile === "object" && record.profile !== null ? (record.profile as LearnerProfile) : {};
    return { kind: "ok", reply: record.reply, ready: record.ready === true, profile };
  }
  if (record.status === "invalid" && typeof record.message === "string") {
    return { kind: "invalid", message: record.message };
  }
  return { kind: "unavailable" };
}

/** Sends the conversation so far and returns the reply. Never throws. */
export async function sendLiveTurn(
  request: LiveRequest,
  fetcher: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<LiveTurnResult> {
  let response: Response;
  try {
    response = await fetcher(LIVE_CHAT_PATH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal,
    });
  } catch {
    return { kind: "unavailable" };
  }
  try {
    return parseLiveResponse(await response.json());
  } catch {
    return { kind: "unavailable" };
  }
}

/** The known answers in the shape the server expects: plain strings only. */
export function toWireProfile(profile: LearnerProfile): Record<string, string> {
  const wire: Record<string, string> = {};
  for (const [key, value] of Object.entries(profile)) {
    if (typeof value === "string") wire[key] = value;
  }
  return wire;
}

/** Index in STEPS of the first required question with no answer yet, or -1 when all are answered. */
export function firstMissingStep(profile: LearnerProfile): number {
  return STEPS.findIndex((step) => !step.optional && profile[step.id] === undefined);
}
