import { Suspense, lazy, useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowRight, Layers, Play, Sparkles } from 'lucide-react';
import { SceneBoundary } from './3d/SceneBoundary';
import { SceneFallback } from './3d/SceneFallback';
import { useWebGLSupport } from '../hooks/useWebGLSupport';

const HeroScene = lazy(() => import('./3d/HeroScene'));

const databases = ['PostgreSQL', 'MySQL', 'MongoDB'];

export function Hero() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sceneRef, { once: true, margin: '160px' });
  const reducedMotion = useReducedMotion();
  const webgl = useWebGLSupport();
  const showScene = Boolean(inView && webgl && !reducedMotion);

  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden pb-10 pt-28 sm:pt-32 lg:pb-16"
    >
      <div className="grid-bg" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full bg-electric-500/12 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[-14%] top-40 h-[420px] w-[420px] rounded-full bg-violet-500/10 blur-[130px]"
      />

      <div className="container-x relative grid items-center gap-10 lg:grid-cols-[1.03fr_0.97fr] lg:gap-4">
        <div className="max-w-2xl">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="eyebrow"
          >
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300" />
            </span>
            Ambiguity-aware query engine
          </motion.span>

          <motion.h1
            id="hero-title"
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 font-display text-[2.55rem] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-6xl lg:text-[4.15rem]"
          >
            <span className="block text-white">Your Questions.</span>
            <span className="block text-gradient">Our Intelligence.</span>
            <span className="block text-white">Perfect Queries.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 max-w-xl text-[15px] leading-relaxed text-slate-400 sm:text-base"
          >
            An ambiguity-aware AI engine that understands natural language, clarifies user intent,
            and generates accurate queries across SQL and NoSQL databases.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <a href="#architecture" className="btn-primary group">
              Explore the System
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </a>
            <a href="#demo" className="btn-ghost group">
              <Play className="h-3.5 w-3.5 fill-current text-cyan-300" />
              Try Interactive Demo
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.4 }}
            className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-white/[0.06] pt-6"
          >
            <span className="mono-label text-slate-500">Speaks</span>
            <ul className="flex flex-wrap items-center gap-2">
              {databases.map((db) => (
                <li
                  key={db}
                  className="rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-slate-300"
                >
                  {db}
                </li>
              ))}
            </ul>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-600">
              · demo runs on sample data
            </span>
          </motion.div>
        </div>

        <div
          ref={sceneRef}
          className="relative h-[330px] w-full sm:h-[430px] lg:h-[600px]"
          aria-label="Interactive 3D visualisation of the Text2Query engine: an AI core linked to database nodes"
          role="img"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[2rem] bg-[radial-gradient(circle_at_58%_45%,rgba(47,107,255,0.16),transparent_62%)]"
          />
          <div className="absolute inset-0">
            {showScene ? (
              <SceneBoundary fallbackLabel="Static preview — WebGL unavailable">
                <Suspense fallback={<SceneFallback label="Rendering 3D scene" />}>
                  <HeroScene />
                </Suspense>
              </SceneBoundary>
            ) : (
              <SceneFallback
                label={
                  !webgl
                    ? 'Static preview — WebGL unavailable'
                    : reducedMotion
                      ? 'Static preview — reduced motion'
                      : 'Preparing 3D scene'
                }
              />
            )}
          </div>

          <motion.div
            aria-hidden="true"
            animate={reducedMotion ? undefined : { y: [0, -9, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute right-0 top-3 flex items-center gap-2 rounded-full border border-white/10 bg-ink-900/80 px-3 py-1.5 backdrop-blur-md sm:right-2 lg:top-10"
          >
            <Sparkles className="h-3.5 w-3.5 text-electric-300" />
            <span className="text-[10.5px] font-medium tracking-wide text-slate-200">
              AI-Powered Query Intelligence
            </span>
          </motion.div>

          <motion.div
            aria-hidden="true"
            animate={reducedMotion ? undefined : { y: [0, 10, 0] }}
            transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute bottom-8 left-0 flex items-center gap-2 rounded-full border border-white/10 bg-ink-900/80 px-3 py-1.5 backdrop-blur-md lg:bottom-16"
          >
            <Layers className="h-3.5 w-3.5 text-violet-400" />
            <span className="text-[10.5px] font-medium tracking-wide text-slate-200">
              SQL + NoSQL Support
            </span>
          </motion.div>

          <div aria-hidden="true" className="pointer-events-none absolute left-3 top-3 h-5 w-5 border-l border-t border-white/15" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 h-5 w-5 border-b border-r border-white/15" />
        </div>
      </div>

      <div className="container-x relative mt-10 hidden items-center justify-center lg:flex">
        <a
          href="#overview"
          className="group flex flex-col items-center gap-2 font-mono text-[10px] uppercase tracking-[0.28em] text-slate-500 transition hover:text-slate-300"
        >
          Scroll to explore
          <span className="relative h-9 w-px overflow-hidden bg-white/10">
            <span className="absolute inset-x-0 top-0 h-3 animate-[float_2.4s_ease-in-out_infinite] bg-gradient-to-b from-electric-400 to-transparent" />
          </span>
          <ArrowDown className="h-3 w-3" />
        </a>
      </div>
    </section>
  );
}
