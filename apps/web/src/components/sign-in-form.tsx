import { Button } from "@midubot/ui/components/button";
import { Input } from "@midubot/ui/components/input";
import { Label } from "@midubot/ui/components/label";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  Loader2Icon,
  LockKeyholeIcon,
  MailIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { authClient } from "@/lib/auth-client";

const schema = z.object({
  email: z.email("Introduce un correo electrónico válido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
});

export const SignInForm = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
    onSubmit: async ({ value }) => {
      setAuthError(null);
      const result = await authClient.signIn.email({
        email: value.email.trim(),
        password: value.password,
      });
      if (result.error) {
        setAuthError(
          result.error.message ||
            "No se pudo iniciar sesión. Revisa el correo y la contraseña."
        );
        return;
      }
      queryClient.clear();
      toast.success("Sesión iniciada");
      await navigate({ to: "/" });
    },
    onSubmitInvalid: () => {
      window.requestAnimationFrame(() => {
        formRef.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus();
      });
    },
    validators: {
      onSubmit: schema,
    },
  });

  return (
    <form
      ref={formRef}
      noValidate
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <form.Field name="email">
        {(field) => {
          const message = field.state.meta.errors[0]?.message;
          const invalid = Boolean(message);
          return (
            <div className="space-y-2">
              <Label htmlFor="email">Correo electrónico</Label>
              <div className="relative">
                <MailIcon
                  aria-hidden="true"
                  size={17}
                  className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
                />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="tu@correo.com"
                  className="h-12 pl-11"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? "email-error" : undefined}
                />
              </div>
              {message ? (
                <p id="email-error" className="text-meta text-danger">
                  {message}
                </p>
              ) : null}
            </div>
          );
        }}
      </form.Field>

      <form.Field name="password">
        {(field) => {
          const message = field.state.meta.errors[0]?.message;
          const invalid = Boolean(message);
          return (
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <div className="relative">
                <LockKeyholeIcon
                  aria-hidden="true"
                  size={17}
                  className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
                />
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="h-12 pr-12 pl-11"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? "password-error" : undefined}
                />
                <button
                  type="button"
                  aria-label={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-muted-foreground hover:text-foreground rounded-control absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center"
                >
                  {showPassword ? (
                    <EyeOffIcon size={18} aria-hidden="true" />
                  ) : (
                    <EyeIcon size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
              {message ? (
                <p id="password-error" className="text-meta text-danger">
                  {message}
                </p>
              ) : null}
            </div>
          );
        }}
      </form.Field>

      {authError ? (
        <div
          role="alert"
          className="bg-danger-soft rounded-control text-meta text-danger flex items-start gap-2 p-3"
        >
          <AlertTriangleIcon
            aria-hidden="true"
            size={16}
            strokeWidth={1.75}
            className="mt-1 shrink-0"
          />
          <span>{authError}</span>
        </div>
      ) : null}

      <form.Subscribe
        selector={(state) => ({ isSubmitting: state.isSubmitting })}
      >
        {({ isSubmitting }) => (
          <Button
            type="submit"
            size="lg"
            className="mt-2 w-full text-[0.9375rem]"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
          >
            {isSubmitting ? "Iniciando sesión…" : "Iniciar sesión"}
            {isSubmitting ? (
              <Loader2Icon
                aria-hidden="true"
                size={16}
                strokeWidth={1.75}
                className="animate-spin"
              />
            ) : (
              <ArrowRightIcon aria-hidden="true" className="size-4.5" />
            )}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
};
