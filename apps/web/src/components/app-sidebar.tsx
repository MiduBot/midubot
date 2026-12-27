import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarLabel,
  SidebarRail,
  SidebarSection,
  SidebarSectionGroup,
} from "@midubot/ui/components/ui/sidebar";
import { Link } from "@tanstack/react-router";

import { AppNav } from "./app-nav";
import { BrandMark } from "./brand-mark";
import { UserMenu } from "./user-menu";

export const AppSidebar = ({
  user,
}: {
  user: { name: string; email: string };
}) => (
  <Sidebar collapsible="dock">
    <SidebarHeader>
      <Link
        to="/"
        aria-label="midubot"
        translate="no"
        className="text-sidebar-foreground focus-visible:inset-ring-sidebar-ring flex items-center gap-2 rounded-lg px-2 py-1 font-sans text-base font-semibold tracking-tight outline-hidden focus-visible:inset-ring"
      >
        <BrandMark size={24} />
        <SidebarLabel className="font-sans text-base font-semibold tracking-tight">
          midubot
        </SidebarLabel>
      </Link>
    </SidebarHeader>
    <SidebarContent>
      <SidebarSectionGroup>
        <SidebarSection label="Consola">
          <AppNav />
        </SidebarSection>
      </SidebarSectionGroup>
    </SidebarContent>
    <SidebarFooter>
      <UserMenu user={user} />
    </SidebarFooter>
    <SidebarRail />
  </Sidebar>
);
