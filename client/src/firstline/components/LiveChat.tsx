import { useEffect, useRef, useState, type FormEvent } from "react";
import type { LiveMessage } from "@shared/firstline";
import { MAX_TEXT_LENGTH } from "../lib/conversation";
import { firstMissingStep, sendLiveTurn, toWireProfile } from "../lib/liveChat";
import type { LearnerProfile } from "../lib/types";

interface LiveChatProps {
  /** Every required answer is known and FirstLine is ready to build the plan. */
  onComplete: (profile: LearnerProfile) => void;
  /** Continue with the guided questions, keeping whatever is already known. */
  onGuided: (profile: LearnerProfile) => void;
}

// `text` is the message to send again on retry. null means the opening message.
type Failure = { kind: "unavailable"; text: string | null } | { kind: "invalid"; message: string };

const BUBBLE = "max-w-[85%] rounded-2xl px-4 py-3 text-base leading-relaxed";

export function LiveChat({ onComplete, onGuided }: LiveChatProps) {
  const [transcript, setTranscript] = useState<LiveMessage[]>([]);
  const [profile, setProfile] = useState<LearnerProfile>({});
  const [busy, setBusy] = useState(false);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [finished, setFinished] = useState<"complete" | "incomplete" | null>(null);
  const [draft, setDraft] = useState("");
  const started = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [transcript.length, busy, failure]);

  // Sends the conversation so far. The user's text is only kept once the server accepts it,
  // so a failed send can be retried without duplicating a message.
  async function send(text: string | null) {
    const request: LiveMessage[] = text === null ? transcript : [...transcript, { from: "user", text }];
    setBusy(true);
    setFailure(null);
    setPendingText(text);
    const result = await sendLiveTurn({ messages: request, profile: toWireProfile(profile) });
    setBusy(false);
    setPendingText(null);

    if (result.kind === "invalid") {
      setFailure({ kind: "invalid", message: result.message });
      return;
    }
    if (result.kind === "unavailable") {
      setFailure({ kind: "unavailable", text });
      return;
    }

    const merged: LearnerProfile = { ...profile, ...result.profile };
    setTranscript([...request, { from: "bot", text: result.reply }]);
    setProfile(merged);
    setDraft("");
    if (result.ready) setFinished(firstMissingStep(merged) === -1 ? "complete" : "incomplete");
  }

  // Opens the conversation once. The opening message is sent with an empty history.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void send(null);
    // Runs only on mount. send reads the empty first-render state on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || finished) return;
    const text = draft.replace(/\s+/g, " ").trim();
    if (text.length === 0) {
      setFailure({ kind: "invalid", message: "Please write a few words, or use the guided questions." });
      return;
    }
    void send(text);
  }

  const shown: LiveMessage[] = pendingText !== null ? [...transcript, { from: "user", text: pendingText }] : transcript;

  return (
    <div className="mx-auto w-full max-w-[720px]">
      <div className="mono mb-4 flex items-center justify-between text-[10px] text-black/55">
        <span>FirstLine guide</span>
        <span>Live chat</span>
      </div>

      <div
        role="log"
        aria-live="polite"
        aria-label="Conversation with FirstLine"
        className="flex min-h-[320px] flex-col gap-3 rounded-[1.5rem] bg-[#f5f1e7] p-5 md:p-7"
      >
        {shown.map((message, index) => (
          <div key={index} className={`flex ${message.from === "user" ? "justify-end" : "justify-start"}`}>
            <p
              className={`${BUBBLE} ${message.from === "user" ? "rounded-br-sm bg-[#1d1d1b] text-white" : "rounded-bl-sm bg-white text-[#1d1d1b] shadow-sm"}`}
            >
              {message.from === "user" && <span className="sr-only">You said: </span>}
              {message.text}
            </p>
          </div>
        ))}
        {busy && (
          <div className="flex justify-start" role="status" aria-label="FirstLine is typing">
            <span className="flex gap-1 rounded-2xl rounded-bl-sm bg-white px-4 py-3 shadow-sm">
              <span className="h-2 w-2 animate-bounce rounded-full bg-[#1d71b8]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-[#1d71b8] [animation-delay:150ms]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-[#1d71b8] [animation-delay:300ms]" />
            </span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="mt-5">
        {failure && (
          <div role="alert" className="mb-3 rounded-xl bg-[#e6007e]/10 px-4 py-3 text-sm font-medium text-[#b0005c]">
            {failure.kind === "invalid"
              ? failure.message
              : "The live chat is not available right now. Try again in a moment, or answer a few guided questions instead."}
          </div>
        )}

        {finished ? (
          <button
            type="button"
            onClick={() => (finished === "complete" ? onComplete(profile) : onGuided(profile))}
            className="focus-ring rounded-full bg-[#1d1d1b] px-6 py-4 text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#e6007e]"
          >
            {finished === "complete" ? "Build my plan" : "Finish with a few questions"}
          </button>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
            <label className="sr-only" htmlFor="firstline-live-answer">Your message</label>
            <input
              id="firstline-live-answer"
              type="text"
              value={draft}
              maxLength={MAX_TEXT_LENGTH}
              disabled={busy}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Type your answer"
              className="focus-ring min-w-0 flex-1 rounded-full border border-black/30 bg-white px-5 py-3 text-base disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={busy || draft.trim().length === 0}
              className="focus-ring rounded-full bg-[#1d1d1b] px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#e6007e] disabled:opacity-50"
            >
              Send
            </button>
          </form>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          {failure?.kind === "unavailable" && !busy && (
            <button
              type="button"
              onClick={() => void send(failure.text)}
              className="focus-ring rounded-full bg-[#1d1d1b] px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#e6007e]"
            >
              Try again
            </button>
          )}
          {!finished && (
            <button
              type="button"
              onClick={() => onGuided(profile)}
              disabled={busy}
              className="focus-ring rounded-full border border-[#1d1d1b] px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] transition-colors hover:bg-[#fcea10] disabled:opacity-50"
            >
              Use guided questions instead
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
