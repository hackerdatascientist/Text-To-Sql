import { Info } from 'lucide-react';
import { algorithms } from '../data/algorithms';
import { AlgorithmVisual } from './algorithms/AlgorithmVisuals';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';
import { SpotlightCard } from './ui/SpotlightCard';

export function Algorithms() {
  return (
    <section id="algorithms" aria-labelledby="algorithms-title" className="section scroll-mt-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            eyebrow="Machine learning"
            title={<span id="algorithms-title">The intelligence behind Text2Query</span>}
            description="Five components, each with a narrow job. Meaning is resolved first; syntax and ranking come after."
          />
        </Reveal>

        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-6">
          {algorithms.map((algorithm, index) => {
            const Icon = algorithm.icon;
            const wide = algorithm.visual === 'execution';

            return (
              <Reveal
                key={algorithm.id}
                delay={0.04 * index}
                className={wide ? 'lg:col-span-6' : 'lg:col-span-3'}
              >
                <SpotlightCard className="flex h-full flex-col p-5 sm:p-6">
                  <div className={wide ? 'grid items-center gap-6 lg:grid-cols-2' : ''}>
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-ink-950/70 text-electric-300">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-600">
                          {algorithm.index}
                        </span>
                      </div>

                      <h3 className="mt-5 font-display text-[17px] font-semibold leading-snug text-white">
                        {algorithm.title}
                      </h3>
                      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-electric-300/80">
                        {algorithm.short}
                      </p>
                      <p className="mt-3 text-[13px] leading-relaxed text-slate-400">
                        {algorithm.description}
                      </p>

                      <ul className="mt-4 space-y-1.5">
                        {algorithm.bullets.map((bullet) => (
                          <li key={bullet} className="flex items-start gap-2 text-[12px] text-slate-400">
                            <span
                              className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-electric-400/70"
                              aria-hidden="true"
                            />
                            {bullet}
                          </li>
                        ))}
                      </ul>

                      <ul className="mt-4 flex flex-wrap gap-1.5">
                        {algorithm.tags.map((tag) => (
                          <li
                            key={tag}
                            className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-slate-500"
                          >
                            {tag}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className={wide ? 'mt-5 lg:mt-0' : 'mt-5'}>
                      <AlgorithmVisual kind={algorithm.visual} />
                    </div>
                  </div>
                </SpotlightCard>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.1}>
          <p className="mx-auto mt-8 flex max-w-3xl items-start justify-center gap-2 text-center text-[11.5px] leading-relaxed text-slate-500">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Execution-based ranking is an execution-informed ranking component, not a separately
            trained model. It combines cross-encoder scores with evidence from a validated,
            read-only execution.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
