import { cn } from "@/lib/utils";

const CENTER = 32;

function polar(radius: number, angleDeg: number) {
  const angle = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: Number((CENTER + radius * Math.cos(angle)).toFixed(2)),
    y: Number((CENTER + radius * Math.sin(angle)).toFixed(2)),
  };
}

function lines(count: number, inner: (index: number) => number, outer: (index: number) => number) {
  return Array.from({ length: count }, (_, index) => {
    const angle = (360 / count) * index;
    const from = polar(inner(index), angle);
    const to = polar(outer(index), angle);
    return { key: index, x1: from.x, y1: from.y, x2: to.x, y2: to.y };
  });
}

const SPOKES = lines(8, () => 5, () => 17);
const RAYS = lines(
  16,
  () => 22,
  (index) => (index % 2 === 0 ? 30 : 26),
);

/**
 * The PUSHAN mark: a sun that is also a chariot wheel. Pushan is the sun-god
 * who guards roads, so the rays and the spokes are the same figure.
 *
 * Parts carry stable class names so the landing page can animate them:
 * `sun-rim`, `sun-spokes`, `sun-rays`, `sun-hub`.
 */
export function Sunmark({
  className,
  strokeScale = 1,
}: {
  className?: string;
  /** Multiplies every stroke width. Use a value below 1 when the mark is drawn large. */
  strokeScale?: number;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden
      focusable="false"
      className={cn("size-8 shrink-0", className)}
    >
      <g className="sun-rays" stroke="currentColor" strokeWidth={1.6 * strokeScale} strokeLinecap="round">
        {RAYS.map((ray) => (
          <line key={ray.key} x1={ray.x1} y1={ray.y1} x2={ray.x2} y2={ray.y2} />
        ))}
      </g>
      <circle
        className="sun-rim"
        cx={CENTER}
        cy={CENTER}
        r="17"
        stroke="currentColor"
        strokeWidth={2 * strokeScale}
      />
      <g className="sun-spokes" stroke="currentColor" strokeWidth={1.6 * strokeScale} strokeLinecap="round">
        {SPOKES.map((spoke) => (
          <line key={spoke.key} x1={spoke.x1} y1={spoke.y1} x2={spoke.x2} y2={spoke.y2} />
        ))}
      </g>
      <circle className="sun-hub" cx={CENTER} cy={CENTER} r="4.5" fill="var(--highlight)" />
    </svg>
  );
}

/** The mark followed by the PUSHAN name in the display face. */
export function Wordmark({
  className,
  markClassName,
}: {
  className?: string;
  markClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display leading-none", className)}>
      <Sunmark className={markClassName} />
      <span>PUSHAN</span>
    </span>
  );
}
