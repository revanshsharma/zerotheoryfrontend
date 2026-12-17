import { describe, expect, it, vi } from "vitest";
import {
  MAX_CONVERSATION_CHARS,
  MAX_MESSAGES,
  buildSystemPrompt,
  guardReply,
  handleChat,
  parseModelOutput,
  toModelTurns,
  validateChatInput,
  type ModelCall,
} from "./chat";
import { RESOURCES } from "../../client/src/firstline/data/resources";

const ALLOWED = new Set(RESOURCES.map((entry) => entry.url));
const GOOD_REPLY = JSON.stringify({ reply: "Tell me more about the thing you want to build.", ready: false, profile: { interest: "web" } });

function stub(raw: string | (() => Promise<string>)): ModelCall {
  return vi.fn(async () => (typeof raw === "string" ? raw : raw())) as unknown as ModelCall;
}

describe("validateChatInput", () => {
  it("rejects a body that is not an object", () => {
    expect(validateChatInput(null).ok).toBe(false);
    expect(validateChatInput("hello").ok).toBe(false);
  });

  it("rejects too many messages", () => {
    const messages = Array.from({ length: MAX_MESSAGES + 1 }, (_, i) => ({ from: i % 2 ? "bot" : "user", text: "hi" }));
    expect(validateChatInput({ messages }).ok).toBe(false);
  });

  it("rejects a user message longer than the limit instead of cutting it", () => {
    const result = validateChatInput({ messages: [{ from: "user", text: "a".repeat(301) }] });
    expect(result.ok).toBe(false);
  });

  it("rejects an unknown sender", () => {
    expect(validateChatInput({ messages: [{ from: "admin", text: "hi" }] }).ok).toBe(false);
  });

  it("rejects a conversation that ends with the assistant", () => {
    const result = validateChatInput({ messages: [{ from: "bot", text: "Hi" }] });
    expect(result.ok).toBe(false);
  });

  it("rejects a conversation that is too long overall", () => {
    // Nine rounds of a long assistant message and a long reply, then one more reply: 8,400 characters in all.
    const messages: { from: string; text: string }[] = [];
    for (let i = 0; i < 9; i++) {
      messages.push({ from: "bot", text: "x".repeat(600) });
      messages.push({ from: "user", text: "y".repeat(300) });
    }
    messages.push({ from: "user", text: "z".repeat(300) });
    expect(messages.reduce((sum, m) => sum + m.text.length, 0)).toBeGreaterThan(MAX_CONVERSATION_CHARS);
    expect(validateChatInput({ messages }).ok).toBe(false);
  });

  it("rejects an answer that is not a valid choice", () => {
    const result = validateChatInput({ messages: [{ from: "user", text: "hi" }], profile: { interest: "cats" } });
    expect(result.ok).toBe(false);
  });

  it("accepts a valid conversation and cleans control characters", () => {
    const result = validateChatInput({
      messages: [{ from: "bot", text: "Hello\u0007 there" }, { from: "user", text: "  I make   websites " }],
      profile: { role: "student", interest: "web", background: "  nurse  " },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.messages).toEqual([
      { from: "bot", text: "Hello there" },
      { from: "user", text: "I make websites" },
    ]);
    expect(result.value.profile).toEqual({ role: "student", interest: "web", background: "nurse" });
  });

  it("drops empty assistant messages", () => {
    const result = validateChatInput({ messages: [{ from: "bot", text: "   " }, { from: "user", text: "hi" }] });
    expect(result.ok && result.value.messages).toEqual([{ from: "user", text: "hi" }]);
  });
});

describe("guardReply", () => {
  it("keeps a verified web address and removes an unverified one", () => {
    const verified = RESOURCES[0].url;
    const out = guardReply(`Try ${verified}. Also see https://example.com/invented.`, ALLOWED);
    expect(out).toContain(verified);
    expect(out).not.toContain("example.com");
  });

  it("replaces vendor and model names", () => {
    const out = guardReply("I am Claude, built by Anthropic.", ALLOWED);
    expect(out).not.toMatch(/claude|anthropic/i);
    expect(out).toContain("FirstLine's assistant");
  });
});

describe("parseModelOutput", () => {
  it("reads a JSON object wrapped in a code fence", () => {
    const turn = parseModelOutput("```json\n" + GOOD_REPLY + "\n```", ALLOWED);
    expect(turn).toEqual({
      reply: "Tell me more about the thing you want to build.",
      ready: false,
      profile: { interest: "web" },
    });
  });

  it("returns null for text that is not JSON", () => {
    expect(parseModelOutput("Sure, here you go!", ALLOWED)).toBeNull();
    expect(parseModelOutput("{not json}", ALLOWED)).toBeNull();
  });

  it("returns null when the reply is empty", () => {
    expect(parseModelOutput(JSON.stringify({ reply: "   " }), ALLOWED)).toBeNull();
  });

  it("keeps only valid profile answers", () => {
    const turn = parseModelOutput(
      JSON.stringify({ reply: "Okay.", ready: true, profile: { interest: "web", hours: "lots", role: "student" } }),
      ALLOWED,
    );
    expect(turn?.ready).toBe(true);
    expect(turn?.profile).toEqual({ interest: "web", role: "student" });
  });
});

describe("buildSystemPrompt", () => {
  it("lists only the verified resources and forbids invented links", () => {
    const prompt = buildSystemPrompt(RESOURCES, {});
    for (const entry of RESOURCES) expect(prompt).toContain(entry.url);
    expect(prompt).toContain("never write a web address yourself");
    expect(prompt).toContain("Never name any AI company");
  });
});

describe("toModelTurns", () => {
  it("starts with the person's side when the conversation opens with the assistant", () => {
    const turns = toModelTurns([{ from: "bot", text: "Hi, what do you do?" }, { from: "user", text: "I study art." }]);
    expect(turns[0].role).toBe("user");
    expect(turns[turns.length - 1]).toEqual({ role: "user", content: "I study art." });
  });

  it("merges neighbouring turns from the same side", () => {
    const turns = toModelTurns([{ from: "user", text: "a" }, { from: "user", text: "b" }]);
    expect(turns).toEqual([{ role: "user", content: "a\nb" }]);
  });
});

describe("handleChat", () => {
  it("answers 400 for bad input without calling the model", async () => {
    const model = stub(GOOD_REPLY);
    const result = await handleChat({ messages: [{ from: "bot", text: "hi" }] }, { model });
    expect(result.status).toBe(400);
    expect(result.body.status).toBe("invalid");
    expect(model).not.toHaveBeenCalled();
  });

  it("answers 503 unavailable when no model is connected", async () => {
    const result = await handleChat({ messages: [{ from: "user", text: "hi" }] }, { model: null });
    expect(result).toEqual({ status: 503, body: { status: "unavailable" } });
  });

  it("returns the reply when the model answers in the agreed shape", async () => {
    const model = stub(GOOD_REPLY);
    const result = await handleChat({ messages: [{ from: "user", text: "I want to build websites" }] }, { model });
    expect(result.status).toBe(200);
    expect(result.body).toEqual({
      status: "ok",
      reply: "Tell me more about the thing you want to build.",
      ready: false,
      profile: { interest: "web" },
    });
  });

  it("sends the system prompt, the turns and an output limit to the model", async () => {
    const model = vi.fn(async () => GOOD_REPLY) as unknown as ModelCall & ReturnType<typeof vi.fn>;
    await handleChat({ messages: [{ from: "user", text: "hi" }], profile: { role: "student" } }, { model });
    const request = (model as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as {
      system: string;
      turns: unknown[];
      maxOutputTokens: number;
    };
    expect(request.system).toContain("Already learned");
    expect(request.system).toContain('"role":"student"');
    expect(request.turns).toEqual([{ role: "user", content: "hi" }]);
    expect(request.maxOutputTokens).toBeGreaterThan(0);
  });

  it("answers 502 unavailable when the model reply cannot be used", async () => {
    const result = await handleChat({ messages: [{ from: "user", text: "hi" }] }, { model: stub("nonsense") });
    expect(result).toEqual({ status: 502, body: { status: "unavailable" } });
  });

  it("answers 502 unavailable when the model call fails, without leaking the error text", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const failing = vi.fn(async () => {
      throw new Error("secret-key-abc123 rejected");
    }) as unknown as ModelCall;
    const result = await handleChat({ messages: [{ from: "user", text: "hi" }] }, { model: failing });
    expect(result).toEqual({ status: 502, body: { status: "unavailable" } });
    expect(JSON.stringify(result)).not.toContain("secret");
    expect(warn.mock.calls.flat().join(" ")).not.toContain("secret");
    warn.mockRestore();
  });

  it("times out a slow model, aborts it and falls back", async () => {
    let seenSignal: AbortSignal | undefined;
    const slow: ModelCall = (request) => {
      seenSignal = request.signal;
      return new Promise<string>(() => {});
    };
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const result = await handleChat({ messages: [{ from: "user", text: "hi" }] }, { model: slow, timeoutMs: 10 });
    expect(result).toEqual({ status: 502, body: { status: "unavailable" } });
    expect(seenSignal?.aborted).toBe(true);
    warn.mockRestore();
  });
});
