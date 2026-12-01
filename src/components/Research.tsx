import { BarChart3, Clock, FlaskConical, Info } from 'lucide-react';
import {
  evaluationMetrics,
  evaluationProtocol,
  illustrativeComparison,
} from '../data/research';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';

const lowerIsBetter = new Set(['Invalid query rate']);

export function Research() {
  return (
    <section id="research" aria-labelledby="research-title" className="section scroll-mt-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            eyebrow="Research & evaluation"
            title={<span id="research-title">Measuring intelligence. Improving accuracy.</span>}
            description="The core research question is whether asking before guessing actually reduces incorrect query generation — and what that accuracy costs in latency."
          />
        </Reveal>

        <div className="mt-14 grid gap-5 lg:grid-cols-[1.08fr_0.92fr]">
          <Reveal>
            <div className="glass relative h-full overflow-hidden p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 font-display text-[15px] font-medium text-white">
                    <BarChart3 className="h-4 w-4 text-electric-300" aria-hidden="true" />
                    Direct vs clarification-aware
                  </p>
                  <p className="mt-1 text-[11.5px] text-slate-500">
                    Study design for the evaluation harness — not measured output.
                  </p>
                </div>
                <span className="rounded-full border border-amber-400/25 bg-amber-400/[0.07] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-amber-200">
                  illustrative data
                </span>
              </div>

              <div className="mt-5 flex items-center gap-5">
                <span className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-400">
                  <span className="h-2 w-2 rounded-sm bg-slate-500/70" /> Direct
                </span>
                <span className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-300">
                  <span className="h-2 w-2 rounded-sm bg-gradient-to-r from-electric-400 to-cyan-300" />
                  Clarification-aware
                </span>
              </div>

              <div className="mt-5 space-y-4">
                {illustrativeComparison.map((point, index) => (
                  <div key={point.label}>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-[11.5px] text-slate-300">{point.label}</p>
                      <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-slate-600">
                        {lowerIsBetter.has(point.label) ? 'lower is better' : 'higher is better'}
                      </span>
                    </div>

                    <div className="mt-1.5 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className="h-full rounded-full bg-slate-500/60 transition-[width] duration-700 ease-out"
                            style={{ width: `${point.direct}%`, transitionDelay: `${index * 60}ms` }}
                          />
                        </div>
                        <span className="w-9 shrink-0 text-right font-mono text-[9.5px] text-slate-500">
                          {point.direct}%
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-electric-400 to-cyan-300 transition-[width] duration-700 ease-out"
                            style={{ width: `${point.clarified}%`, transitionDelay: `${index * 60 + 40}ms` }}
                          />
                        </div>
                        <span className="w-9 shrink-0 text-right font-mono text-[9.5px] text-electric-200">
                          {point.clarified}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-lg border border-amber-400/20 bg-amber-400/[0.045] px-3 py-2.5">
                <p className="flex items-start gap-2 text-[10.5px] leading-relaxed text-amber-200/80">
                  <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                  Placeholder values shown to demonstrate the evaluation dashboard. No experiment has
                  been run, and no accuracy improvement is claimed.
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="glass flex h-full flex-col overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-4 py-3">
                <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-300">
                  <FlaskConical className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                  Evaluation metrics
                </p>
                <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">
                  pending
                </span>
              </div>

              <ul className="divide-y divide-white/[0.05]">
                {evaluationMetrics.map((metric) => (
                  <li key={metric.name} className="px-4 py-2.5 transition-colors hover:bg-white/[0.02]">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[11.5px] font-medium text-slate-200">{metric.name}</p>
                      <span className="shrink-0 rounded border border-white/10 px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.1em] text-slate-500">
                        not measured
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-500">
                      {metric.definition}
                    </p>
                  </li>
                ))}
              </ul>

              <div className="mt-auto flex items-center gap-2 border-t border-white/[0.07] px-4 py-2.5">
                <Clock className="h-3 w-3 text-slate-500" aria-hidden="true" />
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-slate-600">
                  latency reported with and without clarification
                </p>
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <div className="mt-5 rounded-2xl border border-white/[0.06] bg-white/[0.015] p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-[15px] font-medium text-white">Evaluation protocol</h3>
              <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-500">
                how the comparison will be run
              </span>
            </div>
            <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {evaluationProtocol.map((item, index) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border border-white/10 font-mono text-[9px] text-slate-500">
                    {index + 1}
                  </span>
                  <p className="text-[11.5px] leading-relaxed text-slate-400">{item}</p>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
