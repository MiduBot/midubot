import { Button } from "@midubot/ui/components/button";
import { Link } from "@tanstack/react-router";
import { MenuIcon } from "lucide-react";

import { AppNav } from "./app-nav";
import { BrandLockup, BrandMark } from "./brand-mark";
import { GuildSwitcher } from "./guild-switcher";
import { UserMenu } from "./user-menu";

export const AppTopbar = ({
  user,
  onOpenNav,
}: {
  user: { name: string; email: string };
  onOpenNav: () => void;
}) => (
  <header className="border-border bg-ink sticky top-0 z-30 border-b">
    <div className="frame flex h-16 items-center gap-2 sm:gap-4 lg:h-19">
      <Button
        variant="ghost"
        size="icon"
        className="text-foreground -ml-2 lg:hidden"
        aria-label="Abrir navegación"
        onClick={onOpenNav}
      >
        <MenuIcon aria-hidden="true" className="size-5" />
      </Button>
      <Link
        to="/"
        aria-label="midubot"
        translate="no"
        className="flex shrink-0 items-center rounded-md"
      >
        <span className="hidden min-[27rem]:flex">
          <BrandLockup />
        </span>
        <BrandMark size={24} className="min-[27rem]:hidden" />
      </Link>
      <div className="mx-auto hidden lg:block">
        <AppNav />
      </div>
      <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-4 lg:ml-0">
        <GuildSwitcher />
        <UserMenu user={user} />
      </div>
    </div>
  </header>
);
