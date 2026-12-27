import { cn } from "@midubot/ui/lib/utils";

const outerRows: [number, number, number][] = [
  [0, 8, 8],
  [1, 7, 9],
  [2, 6, 9],
  [3, 5, 9],
  [4, 4, 10],
  [5, 3, 10],
  [6, 2, 10],
  [7, 2, 11],
  [8, 2, 11],
  [9, 2, 10],
  [10, 3, 9],
  [11, 4, 8],
  [12, 5, 7],
];

const coreRows: [number, number, number][] = [
  [5, 6, 8],
  [6, 5, 8],
  [7, 4, 9],
  [8, 4, 9],
  [9, 5, 8],
  [10, 6, 7],
];

export const BrandMark = ({
  size = 24,
  className,
}: {
  size?: number;
  className?: string;
}) => {
  const height = Math.round((size * 14) / 12);
  return (
    <svg
      viewBox="0 0 12 14"
      width={size}
      height={height}
      aria-hidden="true"
      focusable="false"
      shapeRendering="crispEdges"
      className={cn("brand-mark shrink-0", className)}
    >
      {outerRows.map(([y, start, end]) => (
        <rect
          key={`outer-${y}`}
          x={start}
          y={y}
          width={end - start + 1}
          height={1}
          fill="var(--color-accent)"
        />
      ))}
      {coreRows.map(([y, start, end]) => (
        <rect
          key={`core-${y}`}
          x={start}
          y={y}
          width={end - start + 1}
          height={1}
          fill="var(--color-accent-soft)"
        />
      ))}
    </svg>
  );
};

export const BrandLockup = ({ size = 23 }: { size?: number }) => (
  <span
    translate="no"
    className="inline-flex items-center gap-[0.3em] leading-none font-extrabold tracking-[-0.04em]"
    style={{ fontSize: size }}
  >
    <BrandMark size={size} />
    midubot
  </span>
);
