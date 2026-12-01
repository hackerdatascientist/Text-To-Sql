import { useState } from 'react';
import { ArrowDown, Database, FileSearch, Layers, Plug, Sparkles } from 'lucide-react';
import { studentsSchema } from '../data/demo';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';

const flow = [
  { label: 'Database Connection', icon: Plug },
  { label: 'Schema Manager', icon: Database },
  { label: 'Tables / Columns / Types', icon: Layers },
  { label: 'Relevant Schema Retrieval', icon: FileSearch },
  { label: 'AI Query Generation', icon: Sparkles },
];

export function SchemaDiscovery() {
  const [hovered, setHovered] = useState<string | null>(null);
  const active = studentsSchema.find((column) => column.name === hovered);

  return (
    <section id="schema" aria-labelledby="schema-title" className="section scroll-mt-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            eyebrow="Automatic schema discovery"
            title={<span id="schema-title">No manual schema input required</span>}
            description="Users do not need to manually provide database tables and columns. Once an authorized database connection is configured, Text2Query retrieves the available schema or collection metadata automatically."
          />
        </Reveal>

        <Reveal delay={0.06}>
          <ol className="mt-12 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {flow.map((step, index) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.label}
                  className="group relative flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-white/10 bg-ink-950/70 text-electric-300">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-mono text-[8.5px] uppercase tracking-[0.16em] text-slate-600">
                      step {index + 1}
                    </span>
                    <span className="block text-[11.5px] leading-tight text-slate-300">{step.label}</span>
                  </span>
                  {index < flow.length - 1 ? (
                    <ArrowDown
                      className="absolute -bottom-2 left-1/2 h-3 w-3 -translate-x-1/2 text-slate-700 sm:hidden"
                      aria-hidden="true"
                    />
                  ) : null}
                </li>
              );
            })}
          </ol>
        </Reveal>

        <div className="mt-8 grid items-stretch gap-5 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <div className="glass relative flex h-full min-h-[340px] flex-col items-center justify-end overflow-hidden p-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_75%,rgba(47,107,255,0.18),transparent_65%)]"
              />

              <div className="relative mb-6 flex w-full flex-1 items-end justify-center">
                <div className="absolute inset-x-6 top-4 space-y-2">
                  {[
                    { table: 'students', cols: '5 columns', active: true, offset: 0 },
                    { table: 'courses', cols: '3 columns', active: false, offset: 1 },
                    { table: 'enrollments', cols: '2 columns', active: false, offset: 2 },
                  ].map((table, index) => (
                    <div
                      key={table.table}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 transition-all duration-500 ${
                        table.active
                          ? 'border-electric-400/40 bg-electric-500/10'
                          : 'border-white/[0.07] bg-ink-900/60 opacity-60'
                      }`}
                      style={{
                        transform: hovered && table.active ? 'translateX(10px)' : 'translateX(0)',
                        marginLeft: `${index * 12}px`,
                        marginRight: `${(2 - index) * 12}px`,
                      }}
                    >
                      <span className="font-mono text-[10.5px] text-slate-200">{table.table}</span>
                      <span className="font-mono text-[9px] text-slate-500">{table.cols}</span>
                    </div>
                  ))}
                </div>

                <svg
                  aria-hidden="true"
                  viewBox="0 0 200 120"
                  className="absolute inset-0 h-full w-full text-electric-400/30"
                  preserveAspectRatio="none"
                >
                  {[0, 1, 2].map((index) => (
                    <path
                      key={index}
                      d={`M100 120 C 100 80, ${60 + index * 40} 60, ${50 + index * 50} ${30 + index * 32}`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1"
                      className="dash-flow"
                    />
                  ))}
                </svg>
              </div>

              <div className="relative mx-auto h-28 w-44" aria-hidden="true">
                <div className="absolute inset-x-0 top-0 h-7 rounded-[50%] border border-electric-400/40 bg-electric-500/15" />
                <div className="absolute inset-x-0 top-3 h-[70px] border-x border-electric-400/25 bg-gradient-to-b from-electric-500/[0.12] to-transparent" />
                <div className="absolute inset-x-0 top-[70px] h-7 rounded-[50%] border border-electric-400/30 bg-electric-500/10" />
                <div className="absolute inset-x-0 top-[26px] h-px bg-electric-400/20" />
                <div className="absolute inset-x-0 top-[46px] h-px bg-electric-400/20" />
                <div className="absolute inset-x-8 top-[84px] h-2 rounded-[50%] bg-electric-500/20 blur-md" />
              </div>

              <p className="relative mt-5 text-center font-mono text-[9.5px] uppercase tracking-[0.18em] text-slate-500">
                {hovered ? `field · ${hovered}` : 'schema introspected'}
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="glass overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-md border border-electric-400/25 bg-electric-500/10 text-electric-300">
                    <Database className="h-3 w-3" />
                  </span>
                  <span className="font-mono text-[11px] text-slate-200">students</span>
                </div>
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-500">
                  hover a field
                </span>
              </div>

              <ul className="divide-y divide-white/[0.05]">
                {studentsSchema.map((column) => {
                  const isActive = hovered === column.name;
                  return (
                    <li key={column.name}>
                      <button
                        type="button"
                        onMouseEnter={() => setHovered(column.name)}
                        onMouseLeave={() => setHovered(null)}
                        onFocus={() => setHovered(column.name)}
                        onBlur={() => setHovered(null)}
                        className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                          isActive ? 'bg-electric-500/[0.09]' : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${
                              isActive ? 'bg-cyan-300 shadow-[0_0_8px_2px_rgba(34,211,238,0.55)]' : 'bg-slate-600'
                            }`}
                          />
                          <span className="font-mono text-[11.5px] text-slate-200">{column.name}</span>
                          <span className="truncate text-[10.5px] text-slate-600">{column.note}</span>
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-electric-300/70">
                          {column.type}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="border-t border-white/[0.07] bg-ink-950/50 p-4">
                <p className="mono-label">Extracted context</p>
                <pre className="code-scroll mt-2 overflow-x-auto font-mono text-[10.5px] leading-relaxed text-slate-400">
                  <code>
                    <span className="tok-punct">{'{'}</span>
                    {'\n  '}
                    <span className="tok-field">"table"</span>
                    <span className="tok-punct">:</span> <span className="tok-string">"students"</span>
                    <span className="tok-punct">,</span>
                    {'\n  '}
                    <span className="tok-field">"linked_columns"</span>
                    <span className="tok-punct">:</span> <span className="tok-punct">[</span>
                    <span className="tok-string">"name"</span>
                    <span className="tok-punct">, </span>
                    <span className="tok-string">{`"${active ? active.name : 'total_marks'}"`}</span>
                    <span className="tok-punct">],</span>
                    {'\n  '}
                    <span className="tok-field">"types"</span>
                    <span className="tok-punct">:</span> <span className="tok-string">"introspected"</span>
                    {'\n'}
                    <span className="tok-punct">{'}'}</span>
                  </code>
                </pre>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                  {active
                    ? `${active.name} — ${active.type}. ${active.note}. Included in the schema slice sent to the models.`
                    : 'Introspection runs once per connection and refreshes when the schema changes.'}
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
