import { BrandMark } from "./brand-mark";

export const PageLoader = () => (
  <div className="bg-background grid min-h-svh place-items-center">
    <output className="text-meta text-muted-foreground flex flex-col items-center gap-3">
      <BrandMark size={32} className="animate-pulse" />
      Cargando consola
    </output>
  </div>
);
