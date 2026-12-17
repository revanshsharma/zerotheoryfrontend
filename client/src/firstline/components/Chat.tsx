import { useEffect, useRef, useState, type FormEvent } from "react";
import { MAX_TEXT_LENGTH, type Step } from "../lib/conversation";

export interface ChatMessage {
  id: number;
  from: "bot" | "user";
  text: string;
}

interface ChatProps {
  messages: ChatMessage[];
  step: Step | null;
  stepNumber: number;
  totalSteps: number;
  typing: boolean;
  error: string | null;
  onAnswer: (value: string | null) => void;
}

export function Chat({ messages, step, stepNumber, totalSteps, typing, error, onAnswer }: ChatProps) {
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, typing]);

  useEffect(() => {
    setDraft("");
    if (step?.kind === "text") inputRef.current?.focus();
  }, [step?.id, step?.kind]);

  function submitText(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onAnswer(draft);
  }

  return (
    <div className="mx-auto w-full max-w-[720px]">
      <div className="mono mb-4 flex items-center justify-between text-[10px] text-black/55">
        <span>FirstLine guide</span>
        {step && <span>Question {stepNumber} of {totalSteps}</span>}
      </div>

      <div
        role="log"
        aria-live="polite"
        aria-label="Conversation with FirstLine"
        className="flex min-h-[320px] flex-col gap-3 rounded-[1.5rem] bg-[#f5f1e7] p-5 md:p-7"
      >
        {messages.map((message) => (
          <div key={message.id} className={`flex ${message.from === "user" ? "justify-end" : "justify-start"}`}>
            <p
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-base leading-relaxed ${message.from === "user" ? "rounded-br-sm bg-[#1d1d1b] text-white" : "rounded-bl-sm bg-white text-[#1d1d1b] shadow-sm"}`}
            >
              {message.from === "user" && <span className="sr-only">You said: </span>}
              {message.text}
            </p>
          </div>
        ))}
        {typing && (
          <div className="flex justify-start" aria-label="FirstLine is typing">
            <span className="flex gap-1 rounded-2xl rounded-bl-sm bg-white px-4 py-3 shadow-sm">
              <span className="h-2 w-2 animate-bounce rounded-full bg-[#1d71b8]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-[#1d71b8] [animation-delay:150ms]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-[#1d71b8] [animation-delay:300ms]" />
            </span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {step && !typing && (
        <div className="mt-5">
          {error && (
            <p role="alert" className="mb-3 rounded-xl bg-[#e6007e]/10 px-4 py-3 text-sm font-medium text-[#b0005c]">
              {error}
            </p>
          )}

          {step.kind === "choice" ? (
            <div role="group" aria-label={step.question} className="flex flex-wrap gap-2">
              {step.options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onAnswer(option.value)}
                  className="focus-ring rounded-full border border-[#1d1d1b] bg-white px-4 py-2.5 text-sm font-bold transition-colors hover:bg-[#fcea10]"
                >
                  {option.label}
                </button>
              ))}
            </div>
          ) : (
            <form onSubmit={submitText} className="flex flex-col gap-3 sm:flex-row">
              <label className="sr-only" htmlFor="firstline-answer">Your answer</label>
              <input
                id="firstline-answer"
                ref={inputRef}
                type="text"
                value={draft}
                maxLength={MAX_TEXT_LENGTH}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Type a short answer"
                className="focus-ring min-w-0 flex-1 rounded-full border border-black/30 bg-white px-5 py-3 text-base"
              />
              <div className="flex gap-2">
                <button type="submit" className="focus-ring rounded-full bg-[#1d1d1b] px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#e6007e]">
                  Send
                </button>
                {step.optional && (
                  <button
                    type="button"
                    onClick={() => onAnswer(null)}
                    className="focus-ring rounded-full border border-[#1d1d1b] px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] transition-colors hover:bg-[#fcea10]"
                  >
                    Skip
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
