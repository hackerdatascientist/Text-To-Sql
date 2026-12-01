import { ArrowUp, Github, Linkedin } from 'lucide-react';
import { Logo } from './ui/Logo';

const footerNav = [
  { label: 'Overview', href: '#overview' },
  { label: 'Architecture', href: '#architecture' },
  { label: 'Algorithms', href: '#algorithms' },
  { label: 'Demo', href: '#demo' },
  { label: 'Technology', href: '#technology' },
  { label: 'Research', href: '#research' },
];

const status = [
  { label: 'Demo mode', value: 'simulated' },
  { label: 'Dataset', value: 'sample only' },
  { label: 'Database', value: 'not connected' },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-8 overflow-hidden border-t border-white/[0.07] pb-8 pt-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-24 h-56 bg-[radial-gradient(ellipse_at_center,rgba(47,107,255,0.14),transparent_70%)]"
      />
      <div className="container-x relative">
        <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-5 font-display text-[19px] font-medium text-gradient-cool">
              “Ask Before Guessing.”
            </p>
            <p className="mt-2 max-w-sm text-[12.5px] leading-relaxed text-slate-400">
              An ambiguity-aware AI engine for natural-language interaction with SQL and NoSQL
              databases.
            </p>

            <div className="mt-5 flex items-center gap-2">
              {[
                { icon: Github, label: 'GitHub' },
                { icon: Linkedin, label: 'LinkedIn' },
              ].map((social) => {
                const Icon = social.icon;
                return (
                  <button
                    key={social.label}
                    type="button"
                    disabled
                    title={`${social.label} link not configured yet`}
                    aria-label={`${social.label} placeholder — link not configured`}
                    className="grid h-9 w-9 cursor-not-allowed place-items-center rounded-lg border border-white/10 text-slate-500"
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}
              <span className="ml-1 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">
                links intentionally unset
              </span>
            </div>
          </div>

          <nav aria-label="Footer navigation">
            <p className="mono-label">Navigation</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 lg:grid-cols-1">
              {footerNav.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="group inline-flex items-center gap-1.5 text-[12px] text-slate-400 transition hover:text-white"
                  >
                    <span className="h-px w-0 bg-electric-400 transition-all duration-300 group-hover:w-3" />
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="mono-label">Build status</p>
            <ul className="mt-4 space-y-2.5">
              {status.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-3 border-b border-white/[0.05] pb-2">
                  <span className="text-[11.5px] text-slate-500">{item.label}</span>
                  <span className="font-mono text-[10px] text-slate-300">{item.value}</span>
                </li>
              ))}
            </ul>
            <a
              href="#home"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-400 transition hover:border-white/25 hover:text-white"
            >
              <ArrowUp className="h-3 w-3" />
              Back to top
            </a>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/[0.07] pt-6 sm:flex-row">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-600">
            © {year} Text2Query · all rights reserved
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-600">
            frontend demonstration · sample data
          </p>
        </div>
      </div>
    </footer>
  );
}
