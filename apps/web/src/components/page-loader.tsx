import { Spinner } from "@heroui/react";

import { BrandMark } from "./brand-mark";

export const PageLoader = () => (
  <div className="bg-background grid min-h-svh place-items-center">
    <output className="text-muted flex flex-col items-center gap-3">
      <BrandMark size={32} className="animate-pulse" />
      <span className="inline-flex items-center gap-2">
        <Spinner aria-label="Cargando consola" size="sm" />
        Cargando consola
      </span>
    </output>
  </div>
);
