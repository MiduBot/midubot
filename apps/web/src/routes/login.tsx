import { createFileRoute } from "@tanstack/react-router";

import SignInForm from "@/components/sign-in-form";

const RouteComponent = () => <SignInForm />;

export const Route = createFileRoute("/login")({
  component: RouteComponent,
});
