import { Database } from 'lucide-react';

type LogoProps = {
  showWordmark?: boolean;
  className?: string;
};

export function Logo({ showWordmark = true, className = '' }: LogoProps) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-[11px] border border-electric-400/30 bg-gradient-to-br from-electric-500/30 via-electric-500/10 to-violet-500/20">
        <span className="absolute inset-0 rounded-[11px] bg-electric-500/25 blur-md" aria-hidden="true" />
        <Database className="relative h-[17px] w-[17px] text-electric-300" strokeWidth={1.8} />
        <span
          className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_2px_rgba(34,211,238,0.65)]"
          aria-hidden="true"
        />
      </span>
      {showWordmark ? (
        <span className="flex flex-col leading-none">
          <span className="font-display text-[12.5px] font-semibold tracking-[0.22em] text-white">
            TEXT2QUERY
          </span>
          <span className="mt-1 font-mono text-[8.5px] uppercase tracking-[0.18em] text-slate-500">
            ask before guessing
          </span>
        </span>
      ) : null}
    </span>
  );
}
