import type { ReactNode } from 'react';
import { ArrowRight, Check, Crown } from 'lucide-react';
import type { AlgorithmVisual as VisualKind } from '../../data/algorithms';

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="relative h-[168px] overflow-hidden rounded-xl border border-white/[0.06] bg-[#050a14]/80 p-3">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(47,107,255,0.1),transparent_65%)]"
      />
      <div className="relative h-full">{children}</div>
    </div>
  );
}

function SchemaLinkVisual() {
  const rows = [
    { table: 'students', cols: 'name · total_marks', active: true },
    { table: 'courses', cols: 'title · credits', active: false },
    { table: 'enrollments', cols: 'student_id · course_id', active: false },
  ];

  return (
    <Frame>
      <div className="flex h-full items-center gap-2">
        <div className="w-[42%] rounded-lg border border-electric-400/25 bg-electric-500/[0.07] p-2">
          <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-slate-500">question</p>
          <p className="mt-1 text-[10.5px] leading-snug text-slate-200">“highest marks?”</p>
          <p className="mt-1.5 font-mono text-[8px] text-electric-300">linker</p>
        </div>

        <div className="relative flex-1">
          <svg
            aria-hidden="true"
            viewBox="0 0 100 120"
            preserveAspectRatio="none"
            className="absolute -left-3 top-0 h-full w-6 text-electric-400/40"
          >
            {[24, 60, 96].map((y) => (
              <path
                key={y}
                d={`M0 60 C 40 60, 60 ${y}, 100 ${y}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                className="dash-flow"
              />
            ))}
          </svg>

          <div className="space-y-1.5 pl-2">
            {rows.map((row) => (
              <div
                key={row.table}
                className={`rounded-md border px-2 py-1.5 ${
                  row.active
                    ? 'border-electric-400/40 bg-electric-500/10'
                    : 'border-white/[0.06] bg-white/[0.02] opacity-70'
                }`}
              >
                <p
                  className={`font-mono text-[9.5px] ${
                    row.active ? 'text-electric-200' : 'text-slate-400'
                  }`}
                >
                  {row.table}
                </p>
                <p className="truncate font-mono text-[8px] text-slate-500">{row.cols}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Frame>
  );
}

function AmbiguityVisual() {
  const options = [
    { label: 'internal_marks', color: '#5c93ff' },
    { label: 'external_marks', color: '#a78bfa' },
    { label: 'total_marks', color: '#22d3ee' },
  ];

  return (
    <Frame>
      <div className="flex h-full flex-col justify-center">
        <div className="mx-auto rounded-lg border border-amber-400/25 bg-amber-400/[0.06] px-2.5 py-1.5">
          <p className="font-mono text-[9px] text-amber-200">“highest marks”</p>
        </div>

        <svg aria-hidden="true" viewBox="0 0 120 24" className="mx-auto h-6 w-28 text-white/20">
          <path d="M60 0 V8 M60 8 H12 V22 M60 8 H108 V22 M60 8 V22" fill="none" stroke="currentColor" strokeWidth="1" />
        </svg>

        <div className="grid grid-cols-3 gap-1.5">
          {options.map((option, i) => (
            <div
              key={option.label}
              className="rounded-md border border-white/[0.08] bg-ink-900/70 px-1.5 py-1.5 text-center"
              style={{ borderColor: `${option.color}44` }}
            >
              <span
                className="mx-auto block h-1.5 w-1.5 rounded-full"
                style={{ background: option.color, boxShadow: `0 0 8px 1px ${option.color}80` }}
              />
              <p className="mt-1 font-mono text-[7.5px] leading-tight text-slate-400">{option.label}</p>
              <p className="mt-0.5 font-mono text-[7px] uppercase tracking-wider text-slate-600">
                {String.fromCharCode(97 + i)}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-2 text-center font-mono text-[8px] uppercase tracking-[0.16em] text-amber-300/80">
          ask before guessing
        </p>
      </div>
    </Frame>
  );
}

function DecoderVisual() {
  return (
    <Frame>
      <div className="flex h-full items-center gap-2">
        <div className="space-y-1">
          {['question', 'schema', 'intent'].map((token) => (
            <span
              key={token}
              className="block rounded border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[7.5px] text-slate-400"
            >
              {token}
            </span>
          ))}
        </div>

        <ArrowRight className="h-3 w-3 shrink-0 text-slate-600" aria-hidden="true" />

        <div className="grid shrink-0 grid-cols-3 gap-1.5 rounded-lg border border-violet-400/20 bg-violet-500/[0.05] p-2">
          {Array.from({ length: 9 }).map((_, i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-300/80"
              style={{ animationDelay: `${i * 120}ms`, animationDuration: '2.4s' }}
            />
          ))}
        </div>

        <ArrowRight className="h-3 w-3 shrink-0 text-slate-600" aria-hidden="true" />

        <div className="flex-1 space-y-1.5">
          {[100, 82, 64].map((width, i) => (
            <span
              key={i}
              className="block h-1.5 rounded-full bg-gradient-to-r from-electric-400/80 via-electric-400/40 to-transparent"
              style={{ width: `${width}%` }}
            />
          ))}
          <p className="pt-0.5 font-mono text-[7.5px] text-slate-500">n-best candidates</p>
        </div>
      </div>
    </Frame>
  );
}

function RankerVisual() {
  const candidates = [
    { label: 'ORDER BY total_marks', score: 0.93, rank: 1 },
    { label: 'ORDER BY internal_marks', score: 0.41, rank: 2 },
    { label: 'ORDER BY external_marks', score: 0.33, rank: 3 },
  ];

  return (
    <Frame>
      <div className="flex h-full flex-col justify-center gap-1.5">
        <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-slate-600">
          cross-encoder ranking
        </p>
        {candidates.map((candidate) => (
          <div
            key={candidate.label}
            className={`flex items-center gap-2 rounded-md border px-2 py-1.5 ${
              candidate.rank === 1
                ? 'border-electric-400/40 bg-electric-500/[0.08]'
                : 'border-white/[0.06] bg-white/[0.02]'
            }`}
          >
            <span
              className={`grid h-4 w-4 shrink-0 place-items-center rounded font-mono text-[8px] ${
                candidate.rank === 1 ? 'bg-electric-500/30 text-electric-200' : 'bg-white/5 text-slate-500'
              }`}
            >
              {candidate.rank}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-[8.5px] text-slate-300">{candidate.label}</p>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full ${
                    candidate.rank === 1
                      ? 'bg-gradient-to-r from-electric-400 to-cyan-300'
                      : 'bg-slate-500/60'
                  }`}
                  style={{ width: `${candidate.score * 100}%` }}
                />
              </div>
            </div>
            <span className="font-mono text-[8px] text-slate-500">{candidate.score.toFixed(2)}</span>
          </div>
        ))}
      </div>
    </Frame>
  );
}

function ExecutionVisual() {
  const rows = [
    { label: 'candidate #1', status: 'valid', rows: 3, winner: true },
    { label: 'candidate #2', status: 'valid', rows: 0, winner: false },
    { label: 'candidate #3', status: 'syntax error', rows: 0, winner: false },
  ];

  return (
    <Frame>
      <div className="flex h-full flex-col justify-center gap-1.5">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-slate-600">
            read-only execution
          </p>
          <span className="rounded border border-emerald-400/25 bg-emerald-400/10 px-1.5 py-0.5 font-mono text-[7px] uppercase text-emerald-300">
            sandboxed
          </span>
        </div>

        {rows.map((row) => (
          <div
            key={row.label}
            className={`flex items-center gap-2 rounded-md border px-2 py-1.5 ${
              row.winner
                ? 'border-cyan-400/35 bg-cyan-500/[0.07]'
                : 'border-white/[0.06] bg-white/[0.02]'
            }`}
          >
            {row.winner ? (
              <Crown className="h-3 w-3 shrink-0 text-cyan-300" aria-hidden="true" />
            ) : (
              <span className="h-3 w-3 shrink-0 rounded-sm border border-white/15" aria-hidden="true" />
            )}
            <span className="flex-1 font-mono text-[8.5px] text-slate-300">{row.label}</span>
            <span
              className={`font-mono text-[7.5px] ${
                row.status === 'valid' ? 'text-emerald-300/90' : 'text-rose-300/80'
              }`}
            >
              {row.status}
            </span>
            <span className="w-10 text-right font-mono text-[7.5px] text-slate-500">
              {row.rows} rows
            </span>
            {row.winner ? <Check className="h-3 w-3 shrink-0 text-cyan-300" aria-hidden="true" /> : null}
          </div>
        ))}

        <p className="pt-0.5 font-mono text-[7.5px] text-slate-500">
          model score + execution evidence → final pick
        </p>
      </div>
    </Frame>
  );
}

export function AlgorithmVisual({ kind }: { kind: VisualKind }) {
  switch (kind) {
    case 'schema-link':
      return <SchemaLinkVisual />;
    case 'ambiguity':
      return <AmbiguityVisual />;
    case 'decoder':
      return <DecoderVisual />;
    case 'ranker':
      return <RankerVisual />;
    case 'execution':
      return <ExecutionVisual />;
    default:
      return null;
  }
}
