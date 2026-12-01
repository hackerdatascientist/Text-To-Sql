import { techStack } from '../data/stack';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';

export function TechnologyStack() {
  return (
    <section id="technology" aria-labelledby="technology-title" className="section scroll-mt-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            eyebrow="Technology"
            title={<span id="technology-title">Built with modern AI technologies</span>}
            description="A lean stack: transformers and adapters on the model side, a typed React interface on top, and the databases the user already runs."
          />
        </Reveal>

        <div className="mt-14 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {techStack.map((tech, index) => {
            const Icon = tech.icon;
            return (
              <Reveal key={tech.name} delay={0.025 * index}>
                <div className="group relative h-full overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 transition-all duration-400 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.04]">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-30"
                    style={{ background: tech.accent }}
                  />
                  <div className="relative flex items-start justify-between gap-2">
                    <span
                      className="grid h-9 w-9 place-items-center rounded-lg border bg-ink-950/70 font-mono text-[10px] font-medium"
                      style={{ borderColor: `${tech.accent}40`, color: tech.accent }}
                      aria-hidden="true"
                    >
                      {tech.glyph}
                    </span>
                    <Icon
                      className="h-3.5 w-3.5 text-slate-600 transition-colors group-hover:text-slate-400"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="relative mt-4 text-[12.5px] font-medium leading-snug text-slate-100">
                    {tech.name}
                  </p>
                  <p className="relative mt-1 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-500">
                    {tech.category}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.1}>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.015] px-4 py-3">
            <p className="text-[11.5px] text-slate-500">
              Icons are text-based glyphs. No third-party logo assets are bundled with this site.
            </p>
            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">
              react · typescript · three.js
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
