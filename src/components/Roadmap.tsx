import { Check, Circle, Loader2 } from 'lucide-react';
import { roadmap, type PhaseStatus } from '../data/research';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';

const statusMeta: Record<PhaseStatus, { label: string; classes: string }> = {
  complete: {
    label: 'Complete',
    classes: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
  },
  'in-progress': {
    label: 'In progress',
    classes: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
  },
  planned: {
    label: 'Planned',
    classes: 'border-white/10 bg-white/[0.03] text-slate-500',
  },
};

export function Roadmap() {
  const inProgress = roadmap.filter((phase) => phase.status === 'in-progress').length;
  const complete = roadmap.filter((phase) => phase.status === 'complete').length;

  return (
    <section id="roadmap" aria-labelledby="roadmap-title" className="section scroll-mt-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            eyebrow="Roadmap"
            title={
              <span id="roadmap-title">
                Building the future of natural language database interaction
              </span>
            }
            description="Status reflects the current build. Unfinished phases are marked as planned rather than complete."
          />
        </Reveal>

        <Reveal delay={0.05}>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            {[
              { label: 'Phases complete', value: String(complete).padStart(2, '0') },
              { label: 'In progress', value: String(inProgress).padStart(2, '0') },
              { label: 'Planned', value: String(roadmap.length - inProgress - complete).padStart(2, '0') },
            ].map((stat) => (
              <div
                key={stat.label}
                className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.02] px-3.5 py-1.5"
              >
                <span className="font-mono text-[11px] text-white">{stat.value}</span>
                <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-slate-500">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </Reveal>

        <div className="relative mx-auto mt-12 max-w-3xl">
          <span
            aria-hidden="true"
            className="absolute bottom-4 left-[13px] top-4 w-px bg-gradient-to-b from-amber-400/40 via-white/10 to-white/5 sm:left-[18px]"
          />

          <ol className="space-y-3">
            {roadmap.map((phase, index) => {
              const meta = statusMeta[phase.status];
              return (
                <Reveal as="li" key={phase.index} delay={0.03 * index}>
                  <div className="relative pl-10 sm:pl-14">
                    <span
                      className={`absolute left-0 top-3 grid h-7 w-7 place-items-center rounded-full border transition-colors sm:h-9 sm:w-9 ${
                        phase.status === 'in-progress'
                          ? 'border-amber-400/45 bg-amber-400/10 text-amber-200 shadow-[0_0_24px_-6px_rgba(251,191,36,0.7)]'
                          : phase.status === 'complete'
                            ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                            : 'border-white/[0.12] bg-ink-950 text-slate-500'
                      }`}
                    >
                      {phase.status === 'complete' ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : phase.status === 'in-progress' ? (
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      ) : (
                        <Circle className="h-2.5 w-2.5" aria-hidden="true" />
                      )}
                    </span>

                    <div className="group rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 transition-colors hover:border-white/15 hover:bg-white/[0.035] sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono text-[10px] text-slate-600">{phase.index}</span>
                          <h3 className="font-display text-[14.5px] font-medium leading-snug text-white">
                            {phase.title}
                          </h3>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.12em] ${meta.classes}`}
                        >
                          {meta.label}
                        </span>
                      </div>

                      <p className="mt-1.5 text-[12px] leading-relaxed text-slate-400">
                        {phase.description}
                      </p>

                      <ul className="mt-2.5 flex flex-wrap gap-1.5">
                        {phase.items.map((item) => (
                          <li
                            key={item}
                            className="rounded border border-white/[0.07] px-1.5 py-0.5 font-mono text-[9px] text-slate-500"
                          >
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
