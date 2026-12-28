import { Link } from "@tanstack/react-router";

import { AppNav } from "./app-nav";
import { BrandMark } from "./brand-mark";
import { UserMenu } from "./user-menu";

export const AppSidebar = ({
  user,
  onNavigate,
}: {
  user: { name: string; email: string };
  onNavigate?: () => void;
}) => (
  <div className="bg-sidebar flex h-full flex-col gap-4 p-3">
    <Link
      to="/"
      onClick={onNavigate}
      aria-label="midubot"
      translate="no"
      className="focus-visible:ring-focus flex w-fit items-center gap-2 rounded-lg px-2 py-1.5 font-sans text-lg font-semibold tracking-tight outline-none focus-visible:ring-2"
    >
      <BrandMark size={24} />
      <span>midubot</span>
    </Link>
    <div className="flex-1 overflow-y-auto">
      <p className="text-muted px-2 pb-2 text-xs font-semibold">Consola</p>
      <AppNav onNavigate={onNavigate} />
    </div>
    <div className="border-sidebar-border border-t pt-3">
      <UserMenu user={user} />
    </div>
  </div>
);
