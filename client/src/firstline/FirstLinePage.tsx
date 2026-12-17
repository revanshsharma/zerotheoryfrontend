import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Chat, type ChatMessage } from "./components/Chat";
import { LiveChat } from "./components/LiveChat";
import { Dashboard } from "./components/Dashboard";
import {
  STEPS,
  answerLabel,
  applyAnswer,
  checkAnswer,
  introAfter,
  isComplete,
} from "./lib/conversation";
import { DEFAULT_PLAN_DAYS, buildRoadmap } from "./lib/roadmap";
import { recommend } from "./lib/recommend";
import { firstMissingStep } from "./lib/liveChat";
import type { LearnerProfile } from "./lib/types";

type Phase = "intro" | "live" | "chat" | "building" | "dashboard" | "error";

interface Pending {
  texts: string[];
  nextIndex: number;
}

const BUILD_DELAY_MS = 900;
const REPLY_DELAY_MS = 550;

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <div className="grain relative overflow-hidden bg-[#1d1d1b] text-white">
      <div className="container relative py-24 md:py-32">
        <p className="mono text-[10px] text-[#fcea10]">FirstLine by ZeroTheory</p>
        <h1 className="display mt-6 max-w-[900px] text-[clamp(3.6rem,9vw,8.5rem)] uppercase">
          You don't need to know where to start.
        </h1>
        <p className="mt-6 max-w-[620px] text-lg leading-relaxed text-white/80 md:text-xl">
          That's what we're here to figure out. Answer a few questions in plain words and FirstLine suggests a first language, explains why, and lays out a plan you can follow.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onStart}
            className="focus-ring rounded-full bg-[#fcea10] px-6 py-4 text-xs font-bold uppercase tracking-[0.12em] text-[#1d1d1b] transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
          >
            Start the conversation
          </button>
          <span className="mono text-[10px] text-white/55">About 3 minutes. No sign-up.</span>
        </div>
      </div>

      <div className="bg-[#f5f1e7] py-16 text-[#1d1d1b] md:py-20">
        <div className="container grid gap-8 md:grid-cols-3">
          {[
            ["01", "Tell us about you", "A few taps and one short sentence about what you want to make. Skip anything you like."],
            ["02", "Get one starting point", "A single recommended language, with the reasons and two fair alternatives, each with its trade-off."],
            ["03", "Follow a roadmap", "A plan for 14, 30 or 60 days, with links from our resource guide, exercises and small projects."],
          ].map(([num, title, body]) => (
            <div key={num} className="border-t-2 border-[#1d1d1b] pt-5">
              <span className="mono text-[10px] text-[#e6007e]">{num}</span>
              <h2 className="mt-3 text-xl font-bold">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-black/70">{body}</p>
            </div>
          ))}
        </div>
        <div className="container mt-12 text-xs leading-relaxed text-black/55">
          Your answers stay in this browser tab and are not saved anywhere. The live chat sends only the messages in the current conversation, and the server does not keep them. If it is not available, the guided questions take over.
        </div>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <a href="/" className="focus-ring inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-black/70 transition-colors hover:text-[#e6007e]">
      <ArrowLeft size={14} aria-hidden="true" /> ZeroTheory
    </a>
  );
}

export default function FirstLinePage() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [profile, setProfile] = useState<LearnerProfile>({});
  const [stepIndex, setStepIndex] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [planDays, setPlanDays] = useState<number>(DEFAULT_PLAN_DAYS);
  const [buildAttempt, setBuildAttempt] = useState(0);

  function startOver() {
    setProfile({});
    setStepIndex(0);
    setMessages([]);
    setPending(null);
    setError(null);
    setPlanDays(DEFAULT_PLAN_DAYS);
    setPhase("intro");
  }

  // The live chat is the main path. It starts with nothing known.
  function startLive() {
    setProfile({});
    setStepIndex(0);
    setMessages([]);
    setPending(null);
    setError(null);
    setPhase("live");
  }

  // The guided questions, starting at the first question that is still unanswered.
  // Anything already known is kept, so nobody is asked the same thing twice.
  function startGuided(known: LearnerProfile) {
    const index = firstMissingStep(known);
    setProfile(known);
    setPending(null);
    setError(null);
    if (index === -1) {
      setPhase("building");
      return;
    }
    const opening = index === 0 ? [STEPS[0].question] : ["Thanks. Let's finish with a few quick questions.", STEPS[index].question];
    setStepIndex(index);
    setMessages(opening.map((text, i) => ({ id: i + 1, from: "bot" as const, text })));
    setPhase("chat");
  }

  function answer(value: string | null) {
    const step = STEPS[stepIndex];
    if (!step || pending) return;
    const check = checkAnswer(step, value);
    if (!check.ok) {
      setError(check.message);
      return;
    }
    setError(null);
    setProfile(applyAnswer(profile, step.id, value));
    const userText = answerLabel(step, check.value);
    setMessages((current) => [...current, { id: current.length + 1, from: "user", text: userText }]);

    const texts: string[] = [];
    const intro = introAfter(stepIndex);
    if (intro) texts.push(intro);
    const nextIndex = stepIndex + 1;
    if (!isComplete(nextIndex)) texts.push(STEPS[nextIndex].question);
    setPending({ texts, nextIndex });
  }

  // A short pause before FirstLine replies, so the chat feels like a conversation.
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => {
      setMessages((current) => [
        ...current,
        ...pending.texts.map((text, i) => ({ id: current.length + i + 1, from: "bot" as const, text })),
      ]);
      setStepIndex(pending.nextIndex);
      setPending(null);
      if (isComplete(pending.nextIndex)) setPhase("building");
    }, REPLY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [pending]);

  // Builds the plan once every question is answered. Failures show an error with a retry.
  useEffect(() => {
    if (phase !== "building") return;
    const timer = window.setTimeout(() => {
      try {
        const rec = recommend(profile);
        buildRoadmap({ track: rec.primary, hours: profile.hours, days: planDays });
        setPhase("dashboard");
      } catch {
        setPhase("error");
      }
    }, BUILD_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [phase, profile, planDays, buildAttempt]);

  const currentStep = phase === "chat" && !isComplete(stepIndex) ? STEPS[stepIndex] : null;

  return (
    <main className="min-h-screen bg-[#f5f1e7] text-[#1d1d1b]">
      <div className="container flex h-20 items-center justify-between">
        <BackLink />
        <span className="mono text-[10px] text-black/55">FirstLine</span>
      </div>

      {phase === "intro" && <Intro onStart={startLive} />}

      {phase === "live" && (
        <section aria-label="Assessment" className="container py-10 md:py-14">
          <LiveChat
            onComplete={(known) => {
              setProfile(known);
              setPhase("building");
            }}
            onGuided={startGuided}
          />
        </section>
      )}

      {phase === "chat" && (
        <section aria-label="Assessment" className="container py-10 md:py-14">
          <Chat
            messages={messages}
            step={currentStep}
            stepNumber={Math.min(stepIndex + 1, STEPS.length)}
            totalSteps={STEPS.length}
            typing={pending !== null}
            error={error}
            onAnswer={answer}
          />
        </section>
      )}

      {phase === "building" && (
        <section role="status" aria-live="polite" className="container flex min-h-[420px] flex-col items-center justify-center py-16 text-center">
          <span className="h-3 w-3 animate-ping rounded-full bg-[#e6007e]" aria-hidden="true" />
          <h2 className="display mt-6 text-[clamp(2.4rem,6vw,4.5rem)] uppercase">Building your plan</h2>
          <p className="mt-4 max-w-[460px] text-base text-black/70">This takes a moment. We are matching your answers to our resource guide.</p>
        </section>
      )}

      {phase === "error" && (
        <section role="alert" className="container flex min-h-[360px] flex-col items-center justify-center py-16 text-center">
          <h2 className="display text-[clamp(2.4rem,6vw,4.5rem)] uppercase">Something went wrong</h2>
          <p className="mt-4 max-w-[460px] text-base text-black/70">We could not build your plan just now. Your answers are still here, so you can try again.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setBuildAttempt((n) => n + 1);
                setPhase("building");
              }}
              className="focus-ring rounded-full bg-[#1d1d1b] px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#e6007e]"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={startOver}
              className="focus-ring rounded-full border border-[#1d1d1b] px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] transition-colors hover:bg-[#fcea10]"
            >
              Start over
            </button>
          </div>
        </section>
      )}

      {phase === "dashboard" && (
        <section aria-label="Your dashboard" className="container pb-20 pt-6">
          <Dashboard
            profile={profile}
            planDays={planDays}
            onPlanDaysChange={setPlanDays}
            onStartOver={startOver}
          />
        </section>
      )}
    </main>
  );
}
