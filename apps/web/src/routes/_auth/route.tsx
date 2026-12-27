import { createFileRoute, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/app-shell";
import { getUser } from "@/functions/get-user";

const AuthLayout = () => {
  const { session } = Route.useRouteContext();
  return (
    <AppShell user={{ name: session.user.name, email: session.user.email }} />
  );
};

export const Route = createFileRoute("/_auth")({
  beforeLoad: async () => {
    const session = await getUser();
    if (!session) {
      throw redirect({ to: "/login" });
    }
    return { session };
  },
  loader: async ({ context }) => {
    await context.queryClient.prefetchQuery(
      context.orpc.guilds.list.queryOptions()
    );
  },
  component: AuthLayout,
});
