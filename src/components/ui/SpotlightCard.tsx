import { useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react';

type SpotlightCardProps = {
  children: ReactNode;
  className?: string;
  glow?: string;
};

export function SpotlightCard({
  children,
  className = '',
  glow = 'rgba(92,147,255,0.16)',
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  function handleMove(event: MouseEvent<HTMLDivElement>) {
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    node.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    node.style.setProperty('--my', `${event.clientY - rect.top}px`);
  }

  const style = { '--mx': '50%', '--my': '0px', '--glow': glow } as CSSProperties;

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      style={style}
      className={`group glass glass-hover relative overflow-hidden ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(340px circle at var(--mx) var(--my), var(--glow), transparent 68%)',
        }}
      />
      {children}
    </div>
  );
}
