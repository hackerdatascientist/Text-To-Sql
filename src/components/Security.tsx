import { ArrowRight, Database, ShieldCheck } from 'lucide-react';
import { securityPrinciples } from '../data/stack';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';
import { SpotlightCard } from './ui/SpotlightCard';

const guardrails = ['Generated', 'Validated', 'Read-only execution'];

export function Security() {
  return (
    <section id="security" aria-labelledby="security-title" className="section scroll-mt-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            eyebrow="Security & validation"
            title={<span id="security-title">Intelligence with control</span>}
            description="A generated query is a proposal, not a command. Every candidate is treated as untrusted until it has been checked."
          />
        </Reveal>

        <div className="mt-14 grid items-center gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-14">
          <Reveal>
            <div className="relative mx-auto w-full max-w-[360px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_45%,rgba(47,107,255,0.22),transparent_65%)]"
              />
              <div className="relative flex h-[300px] items-center justify-center sm:h-[340px]">
                <div className="absolute h-[220px] w-[220px] animate-[pulse-ring_4.5s_ease-out_infinite] rounded-full border border-electric-400/20" />
                <div className="absolute h-[260px] w-[260px] animate-[spin_38s_linear_infinite] rounded-full border border-dashed border-white/10" />

                <svg
                  viewBox="0 0 200 220"
                  className="relative h-[260px] w-[240px]"
                  role="img"
                  aria-label="A database cylinder inside a protective shield"
                >
                  <defs>
                    <linearGradient id="shield-fill" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#5c93ff" stopOpacity="0.24" />
                      <stop offset="55%" stopColor="#2f6bff" stopOpacity="0.08" />
                      <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.18" />
                    </linearGradient>
                    <linearGradient id="shield-stroke" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#8ab8ff" />
                      <stop offset="60%" stopColor="#5c93ff" stopOpacity="0.7" />
                      <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.5" />
                    </linearGradient>
                  </defs>

                  <path
                    d="M100 12 L172 42 V112 C172 158 138 190 100 206 C62 190 28 158 28 112 V42 Z"
                    fill="url(#shield-fill)"
                    stroke="url(#shield-stroke)"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M100 26 L158 51 V112 C158 150 130 177 100 190 C70 177 42 150 42 112 V51 Z"
                    fill="none"
                    stroke="#8ab8ff"
                    strokeOpacity="0.18"
                    strokeWidth="1"
                    strokeDasharray="3 5"
                  />

                  <g>
                    <ellipse cx="100" cy="88" rx="34" ry="11" fill="#0b1a33" stroke="#8ab8ff" strokeOpacity="0.7" />
                    <path d="M66 88 V132 A34 11 0 0 0 134 132 V88" fill="#0b1a33" stroke="#8ab8ff" strokeOpacity="0.55" />
                    <ellipse cx="100" cy="110" rx="34" ry="11" fill="none" stroke="#8ab8ff" strokeOpacity="0.28" />
                    <ellipse cx="100" cy="132" rx="34" ry="11" fill="none" stroke="#8ab8ff" strokeOpacity="0.35" />
                    <circle cx="100" cy="88" r="3" fill="#67e8f9" />
                  </g>

                  <g stroke="#67e8f9" strokeOpacity="0.75" strokeWidth="1.6" strokeLinecap="round">
                    <path d="M84 160 L96 172 L118 146" fill="none" />
                  </g>
                </svg>

                <span className="absolute left-2 top-8 rounded-full border border-white/10 bg-ink-900/80 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-400 backdrop-blur">
                  read-only
                </span>
                <span className="absolute bottom-10 right-0 rounded-full border border-white/10 bg-ink-900/80 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-400 backdrop-blur">
                  timeout 2s
                </span>
              </div>
            </div>
          </Reveal>

          <div>
            <div className="grid gap-3 sm:grid-cols-2">
              {securityPrinciples.map((principle, index) => {
                const Icon = principle.icon;
                return (
                  <Reveal key={principle.title} delay={0.05 * index}>
                    <SpotlightCard className="h-full p-4 sm:p-5">
                      <div className="flex items-start gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-ink-950/70 text-cyan-300">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div>
                          <h3 className="font-display text-[13.5px] font-medium leading-snug text-white">
                            {principle.title}
                          </h3>
                          <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-400">
                            {principle.description}
                          </p>
                        </div>
                      </div>
                    </SpotlightCard>
                  </Reveal>
                );
              })}
            </div>

            <Reveal delay={0.1}>
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.07] bg-ink-950/50 px-4 py-3">
                {guardrails.map((item, index) => (
                  <span key={item} className="flex items-center gap-2">
                    <span className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-400">
                      <ShieldCheck className={`h-3 w-3 ${index === 0 ? 'text-amber-300' : 'text-emerald-400'}`} />
                      {item}
                    </span>
                    {index < guardrails.length - 1 ? (
                      <ArrowRight className="h-3 w-3 text-slate-600" aria-hidden="true" />
                    ) : null}
                  </span>
                ))}
                <span className="ml-auto flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">
                  <Database className="h-3 w-3" />
                  least privilege
                </span>
              </div>
            </Reveal>

            <Reveal delay={0.14}>
              <p className="mt-4 text-[11.5px] leading-relaxed text-slate-500">
                Generated queries are treated as untrusted until validated. Database permissions and
                execution controls help prevent unauthorized or destructive operations. These are
                mitigations, not a guarantee: scoped credentials and database-level permissions
                remain essential.
              </p>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
