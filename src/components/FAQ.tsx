import { useState } from 'react';
import { Plus } from 'lucide-react';
import { faqs } from '../data/research';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" aria-labelledby="faq-title" className="section scroll-mt-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            eyebrow="FAQ"
            title={<span id="faq-title">Questions, answered</span>}
            description="Short answers to the things people ask first about an ambiguity-aware query engine."
          />
        </Reveal>

        <div className="mx-auto mt-12 max-w-3xl space-y-2.5">
          {faqs.map((item, index) => {
            const isOpen = open === index;
            return (
              <Reveal key={item.question} delay={Math.min(index * 0.02, 0.12)}>
                <div
                  className={`overflow-hidden rounded-xl border transition-colors ${
                    isOpen
                      ? 'border-electric-400/25 bg-electric-500/[0.045]'
                      : 'border-white/[0.07] bg-white/[0.02] hover:border-white/15'
                  }`}
                >
                  <h3>
                    <button
                      type="button"
                      id={`faq-button-${index}`}
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${index}`}
                      onClick={() => setOpen(isOpen ? null : index)}
                      className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left sm:px-5 sm:py-4"
                    >
                      <span className="flex items-baseline gap-3">
                        <span className="font-mono text-[9.5px] text-slate-600">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="text-[13px] font-medium text-slate-100 sm:text-[13.5px]">
                          {item.question}
                        </span>
                      </span>
                      <Plus
                        className={`h-4 w-4 shrink-0 transition-transform duration-300 ${
                          isOpen ? 'rotate-45 text-electric-300' : 'text-slate-500'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>

                  <div
                    id={`faq-panel-${index}`}
                    role="region"
                    aria-labelledby={`faq-button-${index}`}
                    aria-hidden={!isOpen}
                    className={`grid transition-all duration-300 ease-out ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="px-4 pb-4 pl-[42px] text-[12.5px] leading-relaxed text-slate-400 sm:px-5 sm:pl-[50px]">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
