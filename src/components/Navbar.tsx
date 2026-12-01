import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, LogIn, Menu, ShieldCheck, UserRound, X } from 'lucide-react';
import { navItems, sectionIds } from '../data/navigation';
import { useActiveSection } from '../hooks/useActiveSection';
import { useAuth } from '../lib/auth';
import { openAuthEvent } from '../lib/auth-events';
import { AuthDialog } from './AuthDialog';
import { Logo } from './ui/Logo';

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const active = useActiveSection(sectionIds);
  const { user } = useAuth();

  useEffect(() => {
    const open = () => setAuthOpen(true);
    window.addEventListener(openAuthEvent, open);
    return () => window.removeEventListener(openAuthEvent, open);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="container-x pt-3 sm:pt-4">
        <nav
          aria-label="Primary"
          className={`relative flex items-center justify-between gap-4 rounded-2xl border px-3.5 py-2.5 transition-all duration-500 sm:px-4 ${
            scrolled || open
              ? 'border-white/10 bg-ink-950/80 shadow-[0_18px_60px_-30px_rgba(0,0,0,0.9)] backdrop-blur-2xl'
              : 'border-white/[0.06] bg-white/[0.02] backdrop-blur-xl'
          }`}
        >
          <a
            href="#home"
            className="rounded-lg py-1"
            aria-label="Text2Query home"
            onClick={() => setOpen(false)}
          >
            <Logo />
          </a>

          <ul className="hidden items-center gap-0.5 xl:flex">
            {navItems.map((item) => {
              const id = item.href.replace('#', '');
              const isActive = active === id;
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    aria-current={isActive ? 'true' : undefined}
                    className={`relative flex items-center rounded-full px-3 py-2 text-[12.5px] font-medium transition-colors ${
                      isActive ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="nav-active-pill"
                        className="absolute inset-0 rounded-full border border-white/10 bg-white/[0.07]"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      />
                    ) : null}
                    <span className="relative z-10">{item.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              aria-label={user ? `Account: ${user.displayName} (${user.role})` : 'Sign in'}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[12.5px] font-medium transition-all ${
                user
                  ? 'border-cyan-300/30 bg-cyan-400/10 text-cyan-100 hover:border-cyan-300/60 hover:text-white'
                  : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              {user ? (
                user.role === 'admin' ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                ) : (
                  <UserRound className="h-3.5 w-3.5 text-electric-300" aria-hidden="true" />
                )
              ) : (
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{user ? user.displayName : 'Sign in'}</span>
            </button>

            <a
              href="#demo"
              className="group hidden items-center gap-1.5 rounded-full border border-electric-400/30 bg-electric-500/10 px-4 py-2 text-[12.5px] font-medium text-electric-200 transition-all hover:border-electric-400/60 hover:bg-electric-500/20 hover:text-white sm:inline-flex"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_2px_rgba(34,211,238,0.6)]" />
              Explore Demo
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>

            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-200 transition hover:border-white/25 hover:text-white xl:hidden"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {open ? (
            <motion.div
              id="mobile-menu"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="absolute inset-x-5 top-[calc(100%-4px)] mt-2 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-white/10 bg-ink-950/95 p-3 shadow-2xl backdrop-blur-2xl sm:inset-x-8 xl:hidden"
            >
              <ul className="flex flex-col">
                {navItems.map((item, index) => (
                  <motion.li
                    key={item.href}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.03 * index, duration: 0.24 }}
                  >
                    <a
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
                    >
                      {item.label}
                      <span className="font-mono text-[10px] text-slate-600">
                        0{index + 1}
                      </span>
                    </a>
                  </motion.li>
                ))}
              </ul>
              <a
                href="#demo"
                onClick={() => setOpen(false)}
                className="btn-primary mt-3 w-full"
              >
                Explore Interactive Demo
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </header>
  );
}
