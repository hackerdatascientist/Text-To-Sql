import { Suspense, lazy, useRef } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';
import { capabilities } from '../data/stack';
import { SceneBoundary } from './3d/SceneBoundary';
import { SceneFallback } from './3d/SceneFallback';
import { useWebGLSupport } from '../hooks/useWebGLSupport';

const AIVisualization = lazy(() => import('./3d/AIVisualization'));

export function SolutionSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '120px' });
  const reducedMotion = useReducedMotion();
  const webgl = useWebGLSupport();
  const showScene = Boolean(inView && webgl && !reducedMotion);

  return (
    <section id="solution" aria-labelledby="solution-title" className="section scroll-mt-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            eyebrow="The solution"
            title={<span id="solution-title">Meet Text2Query</span>}
            description="Text2Query bridges the gap between human language and database systems by understanding intent before generating queries."
          />
        </Reveal>

        <div className="mt-14 grid items-center gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14">
          <Reveal className="min-w-0">
            <div ref={ref} className="relative mx-auto w-full min-w-0 max-w-[440px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[2rem] bg-[radial-gradient(circle_at_50%_50%,rgba(139,92,246,0.16),transparent_66%)]"
              />
              <div className="relative h-[320px] sm:h-[380px]">
                {showScene ? (
                  <SceneBoundary fallbackLabel="Static preview — WebGL unavailable">
                    <Suspense fallback={<SceneFallback label="Rendering 3D core" compact />}>
                      <AIVisualization />
                    </Suspense>
                  </SceneBoundary>
                ) : (
                  <SceneFallback label="Static preview" compact />
                )}
              </div>

              <div className="relative -mt-4 mx-auto w-fit rounded-full border border-white/10 bg-ink-900/80 px-3.5 py-1.5 backdrop-blur">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                  intent resolved before syntax
                </span>
              </div>

              <div className="pointer-events-none absolute left-2 top-6 hidden sm:block">
                <span className="rounded-full border border-electric-400/25 bg-ink-900/80 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.16em] text-electric-300 backdrop-blur">
                  classifier
                </span>
              </div>
              <div className="pointer-events-none absolute bottom-16 right-0 hidden sm:block">
                <span className="rounded-full border border-violet-400/25 bg-ink-900/80 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.16em] text-violet-300 backdrop-blur">
                  generator
                </span>
              </div>
            </div>
          </Reveal>

          <div>
            <ul className="space-y-2.5">
              {capabilities.map((capability, index) => {
                const Icon = capability.icon;
                return (
                  <Reveal as="li" key={capability.title} delay={0.04 * index}>
                    <div className="group relative flex items-start gap-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 transition-all duration-400 hover:border-electric-400/30 hover:bg-electric-500/[0.045]">
                      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-ink-950/80 text-electric-300 transition-colors group-hover:border-electric-400/40 group-hover:text-white">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <h3 className="font-display text-[15px] font-medium text-slate-100">
                            {capability.title}
                          </h3>
                          <span className="font-mono text-[10px] text-slate-600">
                            0{index + 1}
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] leading-relaxed text-slate-400">
                          {capability.description}
                        </p>
                      </div>
                      <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-electric-400/0 transition-colors group-hover:text-electric-400/80" />
                    </div>
                  </Reveal>
                );
              })}
            </ul>

            <Reveal delay={0.12}>
              <a
                href="#demo"
                className="group mt-6 inline-flex items-center gap-2 text-[13px] font-medium text-electric-300 transition hover:text-white"
              >
                See it ask before guessing
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </a>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
