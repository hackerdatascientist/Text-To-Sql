import { useState } from 'react';
import { Database, Layers, Leaf, Sparkles } from 'lucide-react';
import { buildQuery, type DbId } from '../data/demo';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';
import { CodeBlock } from './ui/CodeBlock';

const databases = [
  {
    id: 'postgresql' as DbId,
    name: 'PostgreSQL',
    icon: Database,
    accent: '#5c93ff',
    description: 'Generate SQL queries for relational databases.',
    points: ['Joins across linked tables', 'CTEs and window functions', 'Identifier quoting and LIMIT'],
  },
  {
    id: 'mysql' as DbId,
    name: 'MySQL',
    icon: Layers,
    accent: '#22d3ee',
    description: 'Translate natural-language questions into MySQL-compatible SQL.',
    points: ['Backtick-quoted identifiers', 'MySQL dialect semantics', 'LIMIT and aggregation rules'],
  },
  {
    id: 'mongodb' as DbId,
    name: 'MongoDB',
    icon: Leaf,
    accent: '#a78bfa',
    description: 'Generate MongoDB find queries and aggregation pipelines.',
    points: ['Collection and field linking', 'find with projection and sort', 'Pipeline for computed fields'],
  },
];

export function DatabaseSupport() {
  const [active, setActive] = useState<DbId>('postgresql');
  const query = buildQuery(active, 'total');
  const current = databases.find((db) => db.id === active) ?? databases[0];

  return (
    <section id="databases" aria-labelledby="databases-title" className="section scroll-mt-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            eyebrow="Multi-database"
            title={<span id="databases-title">One language. Multiple databases.</span>}
            description="The user asks once. The resolved intent is emitted in the dialect of whichever database is connected."
          />
        </Reveal>

        <Reveal delay={0.06}>
          <div className="mt-12">
            <div className="relative mx-auto w-fit">
              <div className="flex flex-wrap items-center justify-center gap-2 rounded-full border border-electric-400/30 bg-electric-500/[0.08] px-4 py-2 shadow-[0_0_50px_-16px_rgba(47,107,255,0.8)]">
                <Sparkles className="h-3.5 w-3.5 text-electric-300" aria-hidden="true" />
                <span className="text-[12px] font-medium text-slate-100">One resolved intent</span>
                <span className="hidden font-mono text-[10px] text-electric-300/80 sm:inline">
                  {'{ metric: "total_marks", limit: 3 }'}
                </span>
              </div>
            </div>

            <svg
              aria-hidden="true"
              viewBox="0 0 900 56"
              preserveAspectRatio="none"
              className="mx-auto hidden h-14 w-full max-w-4xl text-electric-400/35 sm:block"
            >
              <path d="M450 0 V18 M450 18 H150 V56 M450 18 H450 V56 M450 18 H750 V56" fill="none" stroke="currentColor" strokeWidth="1" />
              <circle cx="450" cy="18" r="2.5" fill="currentColor" />
            </svg>

            <div className="mt-2 grid gap-4 md:grid-cols-3 sm:-mt-2">
              {databases.map((db) => {
                const Icon = db.icon;
                const selected = active === db.id;
                return (
                  <button
                    key={db.id}
                    type="button"
                    onClick={() => setActive(db.id)}
                    aria-pressed={selected}
                    className={`group relative overflow-hidden rounded-2xl border p-5 text-left transition-all duration-400 ${
                      selected
                        ? 'border-electric-400/45 bg-electric-500/[0.07] shadow-[0_20px_60px_-35px_rgba(47,107,255,0.9)]'
                        : 'border-white/[0.07] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full opacity-25 blur-2xl transition-opacity group-hover:opacity-50"
                      style={{ background: db.accent }}
                    />
                    <span className="relative flex items-center justify-between">
                      <span
                        className="grid h-10 w-10 place-items-center rounded-xl border bg-ink-950/70"
                        style={{ borderColor: `${db.accent}55`, color: db.accent }}
                      >
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">
                        {db.id === 'mongodb' ? 'nosql' : 'sql'}
                      </span>
                    </span>

                    <h3 className="relative mt-4 font-display text-[17px] font-semibold text-white">
                      {db.name}
                    </h3>
                    <p className="relative mt-1.5 text-[12.5px] leading-relaxed text-slate-400">
                      {db.description}
                    </p>

                    <ul className="relative mt-4 space-y-1.5">
                      {db.points.map((point) => (
                        <li key={point} className="flex items-start gap-2 text-[11.5px] text-slate-400">
                          <span
                            className="mt-[6px] h-1 w-1 shrink-0 rounded-full"
                            style={{ background: db.accent }}
                            aria-hidden="true"
                          />
                          {point}
                        </li>
                      ))}
                    </ul>

                    <span
                      className={`relative mt-4 inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] transition-colors ${
                        selected ? 'text-electric-300' : 'text-slate-600 group-hover:text-slate-400'
                      }`}
                    >
                      <span
                        className={`h-1 w-1 rounded-full ${selected ? 'bg-electric-400' : 'bg-slate-600'}`}
                      />
                      {selected ? 'showing output' : 'view output'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="mx-auto mt-10 max-w-4xl">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[12.5px] text-slate-400">
                Same question: <span className="text-slate-200">“Find the top-performing students.”</span>
              </p>
              <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-500">
                resolved · total marks
              </span>
            </div>
            <CodeBlock
              code={query.code}
              language={query.language}
              filename={active === 'mongodb' ? 'mongo_query.js' : `${active}.sql`}
              badge={`${current.name} dialect`}
            />
            <p className="mt-2.5 text-[11.5px] leading-relaxed text-slate-500">{query.explanation}</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
