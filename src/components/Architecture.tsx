import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ChevronRight, Info } from 'lucide-react';
import { archNodes, outputs } from '../data/architecture';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';

const order = [
  'question',
  'schema',
  'ambiguity',
  'decision',
  'clarify',
  'response',
  'resolve',
  'direct',
  'generator',
  'candidates',
  'verifier',
  'validation',
  'emit',
  'result',
];

const graph: Record<string, string[]> = {
  question: ['schema'],
  schema: ['ambiguity'],
  ambiguity: ['decision'],
  decision: ['clarify', 'direct'],
  clarify: ['response'],
  response: ['resolve'],
  resolve: ['generator'],
  direct: ['generator'],
  generator: ['candidates'],
  candidates: ['verifier'],
  verifier: ['validation'],
  validation: ['emit'],
  emit: ['result'],
  result: [],
};

type Tone = 'default' | 'decision' | 'yes' | 'no' | 'final';

function isLinked(a: string, b: string) {
  return a === b || (graph[a]?.includes(b) ?? false) || (graph[b]?.includes(a) ?? false);
}

type NodeButtonProps = {
  id: string;
  selected: string;
  hovered: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  tone?: Tone;
};

function NodeButton({ id, selected, hovered, onSelect, onHover, tone = 'default' }: NodeButtonProps) {
  const node = archNodes[id];
  if (!node) return null;

  const isSelected = selected === id;
  const dimmed = hovered !== null && !isLinked(hovered, id);
  const highlighted = hovered !== null && isLinked(hovered, id) && hovered !== id;

  const toneClasses =
    tone === 'decision'
      ? 'border-amber-400/25 bg-amber-400/[0.045]'
      : tone === 'final'
        ? 'border-cyan-400/25 bg-cyan-400/[0.04]'
        : 'border-white/[0.07] bg-white/[0.025]';

  return (
    <button
      type="button"
      onClick={() => onSelect(id)}
      onMouseEnter={() => onHover(id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(id)}
      onBlur={() => onHover(null)}
      aria-pressed={isSelected}
      className={`group relative flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all duration-300 ${toneClasses} ${
        isSelected
          ? 'border-electric-400/55 bg-electric-500/[0.09] shadow-[0_0_0_1px_rgba(92,147,255,0.16),0_16px_40px_-24px_rgba(47,107,255,0.9)]'
          : 'hover:border-white/20 hover:bg-white/[0.04]'
      } ${highlighted ? 'border-electric-400/35' : ''} ${dimmed ? 'opacity-40' : 'opacity-100'}`}
    >
      <span
        className={`relative grid h-6 w-6 shrink-0 place-items-center rounded-md border font-mono text-[9.5px] ${
          isSelected
            ? 'border-electric-400/50 bg-electric-500/20 text-electric-200'
            : 'border-white/10 bg-ink-950/70 text-slate-500'
        }`}
        aria-hidden="true"
      >
        {String(order.indexOf(id) + 1).padStart(2, '0')}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-slate-500">
          {node.kicker}
        </span>
        <span className="mt-0.5 block truncate text-[13px] font-medium text-slate-100">
          {node.label}
        </span>
      </span>

      <ChevronRight
        className={`h-3.5 w-3.5 shrink-0 transition-transform ${
          isSelected ? 'translate-x-0.5 text-electric-300' : 'text-slate-600 group-hover:translate-x-0.5'
        }`}
        aria-hidden="true"
      />
    </button>
  );
}

function Connector({ active = false, label }: { active?: boolean; label?: string }) {
  const reduced = useReducedMotion();

  return (
    <div className="relative flex h-11 w-full items-center justify-center" aria-hidden="true">
      <span
        className={`absolute inset-y-0 left-1/2 w-px -translate-x-1/2 transition-colors duration-300 ${
          active
            ? 'bg-gradient-to-b from-electric-400/80 to-cyan-400/50'
            : 'bg-gradient-to-b from-electric-400/35 via-white/25 to-electric-400/35'
        }`}
      />
      {!reduced ? (
        <span
          className={`flow-dot absolute left-1/2 top-0 h-1.5 w-1.5 rounded-full ${
            active ? 'bg-cyan-300 shadow-[0_0_10px_2px_rgba(34,211,238,0.8)]' : 'bg-electric-400/70'
          }`}
        />
      ) : null}
      {label ? (
        <span className="absolute left-1/2 top-1/2 ml-3 -translate-y-1/2 rounded border border-white/10 bg-ink-950/90 px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.14em] text-slate-500">
          {label}
        </span>
      ) : null}
    </div>
  );
}

export function Architecture() {
  const [selected, setSelected] = useState('question');
  const [hovered, setHovered] = useState<string | null>(null);
  const node = archNodes[selected];
  const index = order.indexOf(selected);

  const linked = (id: string) => hovered !== null && isLinked(hovered, id);

  function step(direction: -1 | 1) {
    const next = (index + direction + order.length) % order.length;
    setSelected(order[next]);
  }

  const sharedProps = { selected, hovered, onSelect: setSelected, onHover: setHovered };

  return (
    <section id="architecture" aria-labelledby="architecture-title" className="section scroll-mt-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            eyebrow="How it works"
            title={<span id="architecture-title">From natural language to accurate queries</span>}
            description="Every stage is inspectable. Follow the pipeline, open the clarification branch, and see exactly what the engine hands to the next step."
          />
        </Reveal>

        <div className="mt-14 grid gap-8 lg:grid-cols-[1.18fr_0.82fr] lg:gap-10">
          <Reveal className="min-w-0">
            <div className="glass p-4 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <span className="mono-label">Pipeline · 12 stages</span>
                <span className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-slate-500">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  clarification enabled
                </span>
              </div>

              <div className="mx-auto max-w-2xl">
                <NodeButton id="question" {...sharedProps} />
                <Connector active={linked('question') || linked('schema')} />
                <NodeButton id="schema" {...sharedProps} />
                <Connector active={linked('schema') || linked('ambiguity')} />
                <NodeButton id="ambiguity" {...sharedProps} />
                <Connector active={linked('ambiguity') || linked('decision')} />
                <NodeButton id="decision" {...sharedProps} tone="decision" />

                <div className="relative my-1 h-12" aria-hidden="true">
                  <span
                    className={`absolute left-1/2 top-0 h-5 w-px -translate-x-1/2 transition-colors ${
                      linked('decision') ? 'bg-electric-400/70' : 'bg-white/25'
                    }`}
                  />
                  <span className="absolute left-1/2 top-5 h-px w-[42%] -translate-x-full bg-white/25 max-sm:hidden" />
                  <span className="absolute left-1/2 top-5 h-px w-[42%] bg-white/25 max-sm:hidden" />
                  <span className="absolute left-[8%] top-5 hidden h-7 w-px bg-white/25 sm:block" />
                  <span className="absolute right-[8%] top-5 hidden h-7 w-px bg-white/25 sm:block" />
                  <span className="absolute left-1/2 top-5 h-7 w-px -translate-x-1/2 bg-white/25 sm:hidden" />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-amber-400/15 bg-amber-400/[0.02] p-2.5">
                    <p className="mb-2 flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-amber-300/90">
                      <span className="rounded-sm bg-amber-400/15 px-1 py-0.5 text-[8.5px]">yes</span>
                      ambiguous
                    </p>
                    <div className="space-y-0">
                      <NodeButton id="clarify" {...sharedProps} tone="yes" />
                      <Connector active={linked('clarify') || linked('response')} />
                      <NodeButton id="response" {...sharedProps} tone="yes" />
                      <Connector active={linked('response') || linked('resolve')} />
                      <NodeButton id="resolve" {...sharedProps} tone="yes" />
                    </div>
                  </div>

                  <div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.02] p-2.5">
                    <p className="mb-2 flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-emerald-300/90">
                      <span className="rounded-sm bg-emerald-400/15 px-1 py-0.5 text-[8.5px]">no</span>
                      unambiguous
                    </p>
                    <div className="space-y-0">
                      <NodeButton id="direct" {...sharedProps} tone="no" />
                      <Connector />
                      <div className="rounded-xl border border-dashed border-white/10 px-3.5 py-3">
                        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">
                          skipped
                        </p>
                        <p className="mt-1 text-[12px] leading-relaxed text-slate-500">
                          One interpretation dominates, so no question is asked.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="relative my-1 h-11" aria-hidden="true">
                  <span className="absolute left-1/4 top-0 h-5 w-px bg-white/25 max-sm:hidden" />
                  <span className="absolute right-1/4 top-0 h-5 w-px bg-white/25 max-sm:hidden" />
                  <span className="absolute left-[8%] right-[8%] top-5 hidden h-px bg-white/25 sm:block" />
                  <span className="absolute left-1/2 top-5 h-6 w-px -translate-x-1/2 bg-white/25" />
                  <span className="absolute left-1/2 top-[22px] -translate-x-1/2 rounded border border-white/10 bg-ink-950/90 px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.14em] text-slate-500 sm:hidden">
                    merge
                  </span>
                </div>

                <p className="mb-2 text-center font-mono text-[9px] uppercase tracking-[0.18em] text-slate-600">
                  shared intent object
                </p>

                <NodeButton id="generator" {...sharedProps} />
                <Connector active={linked('generator') || linked('candidates')} />
                <NodeButton id="candidates" {...sharedProps} />
                <Connector active={linked('candidates') || linked('verifier')} />
                <NodeButton id="verifier" {...sharedProps} />
                <Connector active={linked('verifier') || linked('validation')} />
                <NodeButton id="validation" {...sharedProps} />
                <Connector active={linked('validation') || linked('emit')} />
                <NodeButton id="emit" {...sharedProps} />

                <Connector label="dialect" active={linked('emit')} />

                <div className="grid gap-2 sm:grid-cols-3">
                  {outputs.map((output) => (
                    <button
                      key={output.id}
                      type="button"
                      onClick={() => {
                        setSelected('emit');
                        document.getElementById('databases')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="group rounded-lg border border-white/[0.07] bg-ink-950/60 p-2.5 text-left transition hover:border-electric-400/35 hover:bg-electric-500/[0.06]"
                      aria-label={`View ${output.label} output examples and multi-database support`}
                    >
                      <span className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-300">
                          {output.label}
                        </span>
                        <ArrowRight className="h-3 w-3 text-slate-600 transition-transform group-hover:translate-x-0.5 group-hover:text-electric-300" />
                      </span>
                      <span className="mt-1.5 block truncate font-mono text-[9.5px] text-slate-500">
                        {output.snippet.split('\n')[0]}
                      </span>
                    </button>
                  ))}
                </div>

                <Connector active={linked('result')} />
                <NodeButton id="result" {...sharedProps} tone="final" />
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="min-w-0">
            <div className="lg:sticky lg:top-24">
              <div className="glass overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-5 py-3">
                  <span className="mono-label">Stage detail</span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {String(index + 1).padStart(2, '0')} / {order.length}
                  </span>
                </div>

                <div className="relative min-h-[320px] p-5 sm:p-6">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={node.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-electric-300">
                        {node.kicker}
                      </p>
                      <h3 className="mt-2 font-display text-xl font-semibold text-white">
                        {node.label}
                      </h3>
                      <p className="mt-2 text-[13px] leading-relaxed text-slate-300">{node.summary}</p>
                      <p className="mt-4 text-[12.5px] leading-relaxed text-slate-400">{node.detail}</p>

                      <ul className="mt-5 flex flex-wrap gap-1.5">
                        {node.tags.map((tag) => (
                          <li
                            key={tag}
                            className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-slate-400"
                          >
                            {tag}
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  </AnimatePresence>

                  <div className="mt-7 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                    <button
                      type="button"
                      onClick={() => step(-1)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11.5px] text-slate-400 transition hover:border-white/25 hover:text-white"
                    >
                      <ArrowLeft className="h-3 w-3" />
                      Prev
                    </button>
                    <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600">
                      click any stage
                    </span>
                    <button
                      type="button"
                      onClick={() => step(1)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11.5px] text-slate-400 transition hover:border-white/25 hover:text-white"
                    >
                      Next
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>

              <p className="mt-3 flex items-start gap-2 px-1 text-[11px] leading-relaxed text-slate-500">
                <Info className="mt-0.5 h-3 w-3 shrink-0" />
                Hovering a stage highlights its neighbours. Clarification runs only when more than
                one interpretation survives the confidence threshold.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
