import { AlertTriangle, Database, Split } from 'lucide-react';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';
import { SpotlightCard } from './ui/SpotlightCard';

const interpretations = ['Internal Marks', 'External Marks', 'Total Marks'];

export function ProblemSection() {
  return (
    <section id="overview" aria-labelledby="problem-title" className="section scroll-mt-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            eyebrow="The problem"
            title={
              <span id="problem-title">
                Why traditional text-to-query systems fall short
              </span>
            }
            description="Generating SQL is a solved formatting problem. Understanding what a person actually meant is not. Three failures keep showing up."
          />
        </Reveal>

        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <Reveal delay={0.05}>
            <SpotlightCard className="h-full p-6 sm:p-7">
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl border border-electric-400/25 bg-electric-500/10 text-electric-300">
                  <Split className="h-5 w-5" />
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-600">
                  01
                </span>
              </div>
              <h3 className="mt-6 font-display text-lg font-semibold text-white">
                Ambiguous Questions
              </h3>
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-slate-400">
                A single natural-language question can have multiple possible meanings.
              </p>

              <div className="mt-6 rounded-xl border border-white/[0.07] bg-ink-950/60 p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-600">
                  Example query
                </p>
                <p className="mt-2 text-[13px] leading-relaxed text-slate-200">
                  “Show students with the highest marks.”
                </p>
                <div className="mt-3.5 space-y-1.5">
                  {interpretations.map((item, i) => (
                    <div
                      key={item}
                      className="flex items-center gap-2 rounded-lg border border-white/[0.05] bg-white/[0.02] px-2.5 py-1.5 transition-colors group-hover:border-white/10"
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: ['#5c93ff', '#a78bfa', '#22d3ee'][i] }}
                      />
                      <span className="text-[11.5px] text-slate-400">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </SpotlightCard>
          </Reveal>

          <Reveal delay={0.12}>
            <SpotlightCard className="h-full p-6 sm:p-7" glow="rgba(167,139,250,0.16)">
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl border border-violet-400/25 bg-violet-500/10 text-violet-400">
                  <Database className="h-5 w-5" />
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-600">
                  02
                </span>
              </div>
              <h3 className="mt-6 font-display text-lg font-semibold text-white">
                Database Complexity
              </h3>
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-slate-400">
                Users need to understand table structures, column names, relationships, and
                database-specific query syntax.
              </p>

              <div className="mt-6 space-y-2 rounded-xl border border-white/[0.07] bg-ink-950/60 p-4 font-mono text-[11px]">
                {[
                  { table: 'students', cols: 'id · name · total_marks' },
                  { table: 'enrollments', cols: 'student_id · course_id' },
                  { table: 'courses', cols: 'id · title · credits' },
                ].map((row) => (
                  <div key={row.table} className="flex items-center gap-2">
                    <span className="text-violet-300">{row.table}</span>
                    <span className="h-px flex-1 bg-white/10" />
                    <span className="text-[10px] text-slate-500">{row.cols}</span>
                  </div>
                ))}
                <div className="flex flex-wrap gap-1.5 pt-1.5">
                  {['JOIN', 'GROUP BY', '$lookup', 'aggregate'].map((token) => (
                    <span
                      key={token}
                      className="rounded border border-white/10 px-1.5 py-0.5 text-[9.5px] text-slate-500"
                    >
                      {token}
                    </span>
                  ))}
                </div>
              </div>
            </SpotlightCard>
          </Reveal>

          <Reveal delay={0.19}>
            <SpotlightCard className="h-full p-6 sm:p-7 md:col-span-2 lg:col-span-1" glow="rgba(34,211,238,0.14)">
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl border border-cyan-400/25 bg-cyan-500/10 text-cyan-300">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-600">
                  03
                </span>
              </div>
              <h3 className="mt-6 font-display text-lg font-semibold text-white">
                Incorrect Query Generation
              </h3>
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-slate-400">
                AI systems may generate queries that execute successfully but answer the wrong
                interpretation of the user’s question.
              </p>

              <div className="mt-6 space-y-2">
                <div className="flex items-center justify-between rounded-lg border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-2">
                  <span className="font-mono text-[10.5px] text-emerald-300">runs successfully</span>
                  <span className="font-mono text-[10px] text-slate-500">200 OK</span>
                </div>
                <div className="rounded-lg border border-rose-400/20 bg-rose-400/[0.05] px-3 py-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10.5px] text-rose-300">
                      answers the wrong question
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">intent ✕</span>
                  </div>
                  <p className="mt-1.5 font-mono text-[10.5px] text-slate-500">
                    ORDER BY internal_marks
                    <span className="ml-2 text-rose-300/80">≠ “marks”</span>
                  </p>
                </div>
              </div>
            </SpotlightCard>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <p className="mt-10 text-center font-display text-lg tracking-tight text-slate-300 sm:text-xl">
            The failure is rarely syntax.{' '}
            <span className="text-gradient-cool font-semibold">It is meaning.</span>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
