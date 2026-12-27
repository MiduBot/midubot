import { Loader } from "@midubot/ui/components/ui/loader";

import { BrandMark } from "./brand-mark";

export const PageLoader = () => (
  <div className="bg-background grid min-h-svh place-items-center">
    <output className="text-muted-foreground flex flex-col items-center gap-3">
      <BrandMark size={32} className="animate-pulse" />
      <span className="inline-flex items-center gap-2">
        <Loader aria-label="Cargando consola" />
        Cargando consola
      </span>
    </output>
  </div>
);
