import { describe, expect, it, vi } from "vitest";
import { firstMissingStep, parseLiveResponse, sendLiveTurn, toWireProfile, LIVE_CHAT_PATH } from "./liveChat";
import type { LearnerProfile } from "./types";

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
}

const REQUEST = { messages: [{ from: "user" as const, text: "I want to make games" }], profile: {} };

describe("sendLiveTurn", () => {
  it("posts the conversation to the chat route and returns the reply", async () => {
    const fetcher = vi.fn(async () => jsonResponse({ status: "ok", reply: "Nice.", ready: false, profile: { interest: "game" } }));
    const result = await sendLiveTurn(REQUEST, fetcher as unknown as typeof fetch);
    expect(fetcher).toHaveBeenCalledWith(LIVE_CHAT_PATH, expect.objectContaining({ method: "POST" }));
    expect(result).toEqual({ kind: "ok", reply: "Nice.", ready: false, profile: { interest: "game" } });
  });

  it("is unavailable when the network fails, without throwing", async () => {
    const fetcher = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    expect(await sendLiveTurn(REQUEST, fetcher as unknown as typeof fetch)).toEqual({ kind: "unavailable" });
  });

  it("is unavailable when the server answers 503 or sends something else", async () => {
    const fetcher503 = vi.fn(async () => jsonResponse({ status: "unavailable" }, 503));
    expect(await sendLiveTurn(REQUEST, fetcher503 as unknown as typeof fetch)).toEqual({ kind: "unavailable" });
    const fetcherHtml = vi.fn(async () => new Response("<html></html>", { status: 500 }));
    expect(await sendLiveTurn(REQUEST, fetcherHtml as unknown as typeof fetch)).toEqual({ kind: "unavailable" });
  });

  it("passes a validation message back to the member", async () => {
    const fetcher = vi.fn(async () => jsonResponse({ status: "invalid", message: "Please write a few words." }, 400));
    expect(await sendLiveTurn(REQUEST, fetcher as unknown as typeof fetch)).toEqual({
      kind: "invalid",
      message: "Please write a few words.",
    });
  });
});

describe("parseLiveResponse", () => {
  it("treats unknown shapes as unavailable", () => {
    expect(parseLiveResponse(null)).toEqual({ kind: "unavailable" });
    expect(parseLiveResponse({ status: "ok" })).toEqual({ kind: "unavailable" });
    expect(parseLiveResponse("text")).toEqual({ kind: "unavailable" });
  });
});

describe("firstMissingStep", () => {
  it("points at the first required question that has no answer", () => {
    expect(firstMissingStep({})).toBe(0);
    expect(firstMissingStep({ role: "student", experience: "never" })).toBe(3);
  });

  it("skips optional questions", () => {
    const complete: LearnerProfile = {
      role: "student",
      experience: "never",
      interest: "web",
      goal: "curiosity",
      hours: "2to5",
      style: "mixed",
      device: "both",
      budget: "free",
    };
    expect(firstMissingStep(complete)).toBe(-1);
  });
});

describe("toWireProfile", () => {
  it("keeps only the plain string answers", () => {
    expect(toWireProfile({ role: "student", background: undefined })).toEqual({ role: "student" });
  });
});
