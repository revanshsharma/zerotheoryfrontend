import { useMemo } from "react";
import { ExternalLink } from "lucide-react";
import { LANGUAGES } from "../data/languages";
import { MINI_PROJECTS, type MiniProject } from "../data/tracks";
import { resolveResources } from "../data/resources";
import { MAX_PLAN_DAYS, MIN_PLAN_DAYS, buildRoadmap } from "../lib/roadmap";
import { answerLabel, STEPS, type StepId } from "../lib/conversation";
import { recommend } from "../lib/recommend";
import type { LearnerProfile } from "../lib/types";

export const PLAN_LENGTHS = [14, 30, 60] as const;

interface DashboardProps {
  profile: LearnerProfile;
  planDays: number;
  onPlanDaysChange: (days: number) => void;
  onStartOver: () => void;
}

const PROFILE_ROWS: { label: string; step: StepId; key: keyof LearnerProfile }[] = [
  { label: "Role", step: "role", key: "role" },
  { label: "Coding experience", step: "experience", key: "experience" },
  { label: "Interest", step: "interest", key: "interest" },
  { label: "Goal", step: "goal", key: "goal" },
  { label: "Time each week", step: "hours", key: "hours" },
  { label: "How you learn", step: "style", key: "style" },
  { label: "Device", step: "device", key: "device" },
  { label: "Budget", step: "budget", key: "budget" },
];

function stepFor(id: StepId) {
  const step = STEPS.find((s) => s.id === id);
  if (!step) throw new Error(`Unknown step ${id}`);
  return step;
}

function SectionShell({ number, title, id, children }: { number: string; title: string; id: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-black/15 py-10">
      <div className="flex items-baseline gap-4">
        <span className="mono text-[10px] text-[#e6007e]">{number}</span>
        <h2 id={id} className="display text-[clamp(2rem,4vw,3rem)] uppercase">{title}</h2>
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function Dashboard({ profile, planDays, onPlanDaysChange, onStartOver }: DashboardProps) {
  const recommendation = useMemo(() => recommend(profile), [profile]);
  const language = LANGUAGES[recommendation.primary];
  const plan = useMemo(
    () => buildRoadmap({ track: recommendation.primary, hours: profile.hours, days: planDays }),
    [recommendation.primary, profile.hours, planDays],
  );

  const resourceIds = useMemo(() => {
    const seen = new Set<string>();
    const ids: string[] = [];
    for (const week of plan.weeks) {
      for (const id of week.resourceIds) {
        if (!seen.has(id)) {
          seen.add(id);
          ids.push(id);
        }
      }
    }
    return ids;
  }, [plan]);
  const resources = useMemo(() => resolveResources(resourceIds), [resourceIds]);

  const projects = useMemo(() => {
    const seen = new Set<string>();
    const list: MiniProject[] = [];
    for (const week of plan.weeks) {
      if (week.miniProjectId && !seen.has(week.miniProjectId) && MINI_PROJECTS[week.miniProjectId]) {
        seen.add(week.miniProjectId);
        list.push(MINI_PROJECTS[week.miniProjectId]);
      }
    }
    return list;
  }, [plan]);

  const firstTask = plan.weeks[0]?.days[0]?.task ?? "";

  return (
    <div className="mx-auto w-full max-w-[860px]">
      <header className="pb-6">
        <p className="mono text-[10px] text-[#e6007e]">Your FirstLine dashboard</p>
        <h1 className="display mt-4 text-[clamp(3rem,8vw,6rem)] uppercase">
          Start with <span className="text-[#1d71b8]">{language.name}</span>
        </h1>
        <p className="mt-4 max-w-[620px] text-base leading-relaxed text-black/70">{language.summary}</p>
      </header>

      <SectionShell number="01" title="Your learner profile" id="sec-profile">
        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {PROFILE_ROWS.map((row) => {
            const value = profile[row.key];
            const text = value === undefined ? "Not given" : answerLabel(stepFor(row.step), value as string);
            return (
              <div key={row.label} className="border-b border-black/10 pb-2">
                <dt className="mono text-[10px] text-black/55">{row.label}</dt>
                <dd className="mt-1 text-base font-medium">{text}</dd>
              </div>
            );
          })}
          {profile.idea && (
            <div className="border-b border-black/10 pb-2 sm:col-span-2">
              <dt className="mono text-[10px] text-black/55">Your idea</dt>
              <dd className="mt-1 text-base font-medium">{profile.idea}</dd>
            </div>
          )}
        </dl>
        {recommendation.mode === "explore" && (
          <p className="mt-5 rounded-2xl bg-[#fcea10] p-4 text-sm">
            You are still exploring, so this is a gentle first step rather than a final answer.
          </p>
        )}
      </SectionShell>

      <SectionShell number="02" title="Recommended starting point" id="sec-language">
        <div className="rounded-[1.5rem] bg-[#1d71b8] p-6 text-white">
          <h3 className="display text-4xl uppercase">{language.name}</h3>
          <p className="mt-3 text-sm leading-relaxed text-white/85">{language.goodFor}</p>
          <p className="mt-4 text-sm leading-relaxed text-white/85"><strong>Build first:</strong> {language.buildAfter}</p>
          <p className="mt-2 text-sm leading-relaxed text-white/85"><strong>Move on when:</strong> {language.moveOnWhen}</p>
          {language.gapNote && <p className="mt-4 rounded-xl bg-white/15 p-3 text-sm">{language.gapNote}</p>}
        </div>
      </SectionShell>

      <SectionShell number="03" title="Why this fits you" id="sec-why">
        <ul className="list-disc space-y-2 pl-5 text-base leading-relaxed">
          {recommendation.reasons.map((reason) => <li key={reason}>{reason}</li>)}
        </ul>
      </SectionShell>

      <SectionShell number="04" title="Other paths and trade-offs" id="sec-alternatives">
        <div className="grid gap-3 sm:grid-cols-2">
          {recommendation.alternatives.map((alt) => (
            <div key={alt.id} className="rounded-2xl border border-black/15 p-5">
              <h3 className="text-lg font-bold">{LANGUAGES[alt.id].name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-black/75">{alt.reason}</p>
              <p className="mt-3 text-sm leading-relaxed"><strong>Trade-off:</strong> {alt.tradeOff}</p>
            </div>
          ))}
        </div>
      </SectionShell>

      <SectionShell number="05" title="Your roadmap" id="sec-roadmap">
        <div role="group" aria-label="Plan length" className="flex flex-wrap items-center gap-2">
          {PLAN_LENGTHS.map((days) => (
            <button
              key={days}
              type="button"
              aria-pressed={planDays === days}
              onClick={() => onPlanDaysChange(days)}
              className={`focus-ring rounded-full border px-4 py-2 text-xs font-bold uppercase tracking-[0.1em] transition-colors ${planDays === days ? "border-[#1d1d1b] bg-[#1d1d1b] text-white" : "border-black/30 hover:border-[#e6007e]"}`}
            >
              {days} days
            </button>
          ))}
          <span className="mono ml-2 text-[10px] text-black/55">
            {MIN_PLAN_DAYS} to {MAX_PLAN_DAYS} days allowed. About {plan.sessionsPerWeek} sessions a week of {plan.minutesPerSession} minutes.
          </span>
        </div>
        <ol className="mt-6 space-y-5">
          {plan.weeks.map((week) => (
            <li key={week.week} className="rounded-2xl bg-[#f5f1e7] p-5">
              <h3 className="text-lg font-bold">Week {week.week}: {week.title}</h3>
              <p className="mt-1 text-sm text-black/75">{week.objective}</p>
              <ul className="mt-4 space-y-2">
                {week.days.map((session) => (
                  <li key={`${week.week}-${session.day}-${session.activity}`} className="flex flex-wrap gap-x-3 text-sm">
                    <span className="mono text-[10px] text-black/55">Day {session.day}</span>
                    <span className="font-bold">{session.activity}</span>
                    <span className="text-black/50">{session.minutes} min</span>
                    <span className="w-full text-black/80 sm:w-auto sm:flex-1">{session.task}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </SectionShell>

      <SectionShell number="06" title="Curated resources" id="sec-resources">
        <p className="mb-4 text-sm text-black/70">These links come from the Beginner Coding Resources guide. Each one opens in a new tab.</p>
        <ul className="divide-y divide-black/10">
          {resources.map((entry) => (
            <li key={entry.id} className="py-3">
              <a href={entry.url} target="_blank" rel="noopener noreferrer" className="focus-ring group inline-flex items-center gap-2 font-bold hover:text-[#e6007e]">
                {entry.title}
                <ExternalLink size={14} aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
              <p className="text-sm text-black/65">{entry.note}</p>
            </li>
          ))}
        </ul>
      </SectionShell>

      <SectionShell number="07" title="Beginner exercises" id="sec-exercises">
        <ol className="space-y-4">
          {plan.weeks.map((week) => (
            <li key={week.week}>
              <h3 className="mono text-[10px] text-black/55">Week {week.week}</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">
                {week.exercises.map((exercise) => <li key={exercise}>{exercise}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </SectionShell>

      <SectionShell number="08" title="Mini-projects" id="sec-projects">
        <div className="grid gap-3 sm:grid-cols-2">
          {projects.map((project) => (
            <div key={project.id} className="rounded-2xl border border-black/15 p-5">
              <h3 className="text-lg font-bold">{project.name}</h3>
              <p className="mt-2 text-sm text-black/75"><strong>Skills:</strong> {project.skills}</p>
              <p className="mt-1 text-sm text-black/75"><strong>First version:</strong> {project.firstVersion}</p>
            </div>
          ))}
        </div>
      </SectionShell>

      <SectionShell number="09" title="Learning milestones" id="sec-milestones">
        <ol className="space-y-4">
          {plan.weeks.map((week) => (
            <li key={week.week} className="border-l-2 border-[#e6007e] pl-4">
              <h3 className="font-bold">Week {week.week}</h3>
              <p className="mt-1 text-sm"><strong>Milestone:</strong> {week.milestone}</p>
              <p className="mt-1 text-sm"><strong>Check yourself:</strong> {week.checkpoint}</p>
            </li>
          ))}
        </ol>
      </SectionShell>

      <SectionShell number="10" title="Next steps" id="sec-next">
        <ul className="list-disc space-y-2 pl-5 text-base leading-relaxed">
          <li>Start today with the first task: {firstTask}</li>
          <li>Keep each session short and write one sentence about what you learned.</li>
          <li>At the end of each week, check the checkpoint before you move on.</li>
          <li>Feel free to start over with different answers and see another path.</li>
        </ul>
        <button
          type="button"
          onClick={onStartOver}
          className="focus-ring mt-6 inline-flex items-center rounded-full border border-[#1d1d1b] bg-[#1d1d1b] px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#e6007e]"
        >
          Start over
        </button>
      </SectionShell>
    </div>
  );
}
