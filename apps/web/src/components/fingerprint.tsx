import { cn } from "@midubot/ui/lib/utils";
import { useCallback, useState } from "react";

import { colorSignatureCells, hashBits } from "@/lib/hash";

export const BitGrid = ({
  hash,
  label,
  className,
}: {
  hash: string | null | undefined;
  label: string;
  className?: string;
}) => {
  const bits = hashBits(hash);

  if (!bits) {
    return (
      <div className="text-micro text-muted-foreground font-mono">
        {label}: sin datos
      </div>
    );
  }

  const active = bits.reduce<number>((sum, bit) => sum + bit, 0);

  return (
    <figure className={className}>
      <div
        aria-hidden="true"
        className="bg-surface-strong grid grid-cols-8 gap-px overflow-hidden rounded-md"
      >
        {bits.map((bit, index) => (
          <span
            key={index}
            className={cn(
              "aspect-square",
              bit ? "bg-primary-hover" : "bg-background"
            )}
          />
        ))}
      </div>
      <figcaption className="text-micro text-muted-foreground mt-2 flex flex-wrap items-center justify-between gap-x-1">
        <span>{label}</span>
        <span className="tabular-nums">{active}/64</span>
      </figcaption>
    </figure>
  );
};

export const ColorSignature = ({
  signature,
  label = "Firma de color",
  className,
}: {
  signature: string | null | undefined;
  label?: string;
  className?: string;
}) => {
  const cells = colorSignatureCells(signature);

  if (!cells) {
    return (
      <div
        className={cn(
          "bg-surface-strong text-micro text-muted-foreground grid aspect-[4/3] place-items-center font-mono",
          className
        )}
      >
        Sin firma de color
      </div>
    );
  }

  return (
    <figure className={className}>
      <div
        aria-hidden="true"
        className="bg-border rounded-control grid aspect-[2/1] grid-cols-4 grid-rows-4 gap-px overflow-hidden"
      >
        {cells.map((color, index) => (
          <span key={index} style={{ backgroundColor: color }} />
        ))}
      </div>
      <figcaption className="sr-only">
        {label}: mosaico de 16 colores
      </figcaption>
    </figure>
  );
};

interface PreviewState {
  url: string | null | undefined;
  failed: boolean;
  loaded: boolean;
}

export const ImagePreview = ({
  url,
  colorSig,
  fit = "cover",
  className,
}: {
  url: string | null | undefined;
  colorSig: string | null | undefined;
  fit?: "cover" | "contain";
  className?: string;
}) => {
  const [state, setState] = useState<PreviewState>({
    url,
    failed: false,
    loaded: false,
  });

  const sameUrl = state.url === url;
  const failed = sameUrl ? state.failed : false;
  const loaded = sameUrl ? state.loaded : false;
  const cells = colorSignatureCells(colorSig);
  const showImage = Boolean(url) && !failed;

  const imgRef = useCallback(
    (node: HTMLImageElement | null) => {
      if (!node || !node.complete) {
        return;
      }
      if (node.naturalWidth > 0) {
        setState((prev) =>
          prev.url === url && prev.loaded
            ? prev
            : { url, failed: false, loaded: true }
        );
      } else {
        setState((prev) =>
          prev.url === url && prev.failed
            ? prev
            : { url, failed: true, loaded: false }
        );
      }
    },
    [url]
  );

  let fallbackLabel = "Sin vista";
  if (failed) {
    fallbackLabel = "Vista no disponible";
  } else if (cells) {
    fallbackLabel = "Firma de color";
  }

  const fallback = cells ? (
    <div className="bg-border grid size-full grid-cols-4 grid-rows-4 gap-px">
      {cells.map((color, index) => (
        <span key={index} style={{ backgroundColor: color }} />
      ))}
    </div>
  ) : null;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "bg-surface-strong relative size-full overflow-hidden",
        className
      )}
    >
      {showImage ? (
        <img
          key={url}
          ref={imgRef}
          src={url ?? undefined}
          alt=""
          loading="lazy"
          decoding="async"
          onLoad={() => setState({ url, failed, loaded: true })}
          onError={() => setState({ url, failed: true, loaded })}
          className={cn(
            "ease-snappy size-full transition-opacity duration-150",
            fit === "cover" ? "object-cover" : "object-contain",
            loaded ? "opacity-100" : "opacity-0"
          )}
        />
      ) : null}

      {showImage ? null : fallback}

      {showImage && !loaded ? (
        <div className="bg-surface-strong absolute inset-0" />
      ) : null}

      {showImage ? null : (
        <span className="bg-background text-micro text-ink-muted absolute bottom-2 left-2 max-w-[calc(100%-1rem)] rounded-md px-2 py-1">
          {fallbackLabel}
        </span>
      )}
    </div>
  );
};
