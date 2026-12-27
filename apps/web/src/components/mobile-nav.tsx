import {
  Dialog,
  DialogCloseButton,
  DialogContent,
  DialogTitle,
} from "@midubot/ui/components/dialog";

import { AppNav } from "./app-nav";
import { BrandLockup } from "./brand-mark";

export const MobileNav = ({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent variant="left" aria-describedby={undefined}>
      <DialogTitle className="sr-only">Navegación</DialogTitle>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3">
        <div className="mb-5 px-3 pt-2">
          <BrandLockup />
        </div>
        <DialogCloseButton />
        <AppNav onNavigate={() => onOpenChange(false)} />
        <div className="mt-auto pt-4">
          <img
            alt=""
            className="w-full rounded-xl [image-rendering:pixelated]"
            src="/guardia.png"
          />
        </div>
      </div>
    </DialogContent>
  </Dialog>
);
