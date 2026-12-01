type SceneFallbackProps = {
  label?: string;
  compact?: boolean;
};

export function SceneFallback({ label, compact = false }: SceneFallbackProps) {
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center gap-5"
      role="img"
      aria-label="Stylised database core illustration"
    >
      <div className={`relative ${compact ? 'h-40 w-40' : 'h-60 w-60 sm:h-72 sm:w-72'}`}>
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_50%,rgba(47,107,255,0.28),transparent_62%)] blur-2xl" />
        <div className="absolute inset-0 animate-[spin_32s_linear_infinite] rounded-full border border-electric-400/25" />
        <div className="absolute inset-6 animate-[spin_24s_linear_infinite_reverse] rounded-full border border-violet-400/25" />
        <div className="absolute inset-12 animate-[spin_18s_linear_infinite] rounded-full border border-cyan-400/20" />
        <div className="absolute inset-[30%] rounded-full bg-[radial-gradient(circle_at_36%_30%,#dbe7ff,rgba(92,147,255,0.75)_38%,rgba(29,81,230,0.25)_68%,transparent_78%)] shadow-[0_0_60px_18px_rgba(47,107,255,0.35)]" />
        <div className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 rounded-full bg-cyan-300 shadow-[0_0_14px_4px_rgba(34,211,238,0.6)]" />
        <div className="absolute bottom-1 right-4 h-1.5 w-1.5 rounded-full bg-violet-300 shadow-[0_0_12px_3px_rgba(167,139,250,0.55)]" />
      </div>
      {label ? (
        <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-slate-500">{label}</p>
      ) : null}
    </div>
  );
}
