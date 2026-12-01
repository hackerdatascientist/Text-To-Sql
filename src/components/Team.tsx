import { Github, Linkedin } from 'lucide-react';
import { team } from '../data/research';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';
import { SpotlightCard } from './ui/SpotlightCard';

export function Team() {
  return (
    <section id="team" aria-labelledby="team-title" className="section scroll-mt-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            eyebrow="Team"
            title={<span id="team-title">Meet the team behind Text2Query</span>}
            description="Three roles, three responsibilities. Names and profile links are placeholders to be filled in before publication."
          />
        </Reveal>

        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {team.map((member, index) => (
            <Reveal key={`${member.role}-${index}`} delay={0.05 * index}>
              <SpotlightCard className="flex h-full flex-col p-6">
                <div className="flex items-start justify-between">
                  <div className="relative">
                    <span className="absolute inset-0 rounded-2xl bg-gradient-to-br from-electric-500/40 to-violet-500/40 blur-lg" aria-hidden="true" />
                    <span className="relative grid h-14 w-14 place-items-center rounded-2xl border border-white/15 bg-gradient-to-br from-electric-500/25 to-violet-500/20 font-display text-[15px] font-semibold text-white">
                      {member.initials}
                    </span>
                  </div>
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">
                    role 0{index + 1}
                  </span>
                </div>

                <h3 className="mt-5 font-display text-[15.5px] font-medium text-white">
                  Team Member 0{index + 1}
                </h3>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-electric-300/80">
                  {member.role}
                </p>
                <p className="mt-3 flex-1 text-[12.5px] leading-relaxed text-slate-400">
                  {member.focus}
                </p>

                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {member.tags.map((tag) => (
                    <li
                      key={tag}
                      className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[9px] text-slate-500"
                    >
                      {tag}
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4">
                  <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">
                    profile placeholder
                  </span>
                  <div className="flex items-center gap-1.5">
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
                          aria-label={`${social.label} profile placeholder — link not configured`}
                          className="grid h-8 w-8 cursor-not-allowed place-items-center rounded-lg border border-white/10 text-slate-500"
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1}>
          <p className="mt-6 text-center text-[11px] text-slate-500">
            No real names, credentials or external profiles are displayed on this demo build.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
