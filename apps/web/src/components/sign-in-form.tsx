import {
  ArrowRightIcon,
  EnvelopeIcon,
  EyeIcon,
  EyeSlashIcon,
  LockClosedIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@midubot/ui/components/ui/button";
import { FieldError, Label } from "@midubot/ui/components/ui/field";
import { Input, InputGroup } from "@midubot/ui/components/ui/input";
import { Loader } from "@midubot/ui/components/ui/loader";
import { Note } from "@midubot/ui/components/ui/note";
import { TextField } from "@midubot/ui/components/ui/text-field";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";
import { loginSchema } from "@/lib/login-schema";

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
      onSubmit: loginSchema,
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
            <TextField
              name={field.name}
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              isInvalid={invalid}
            >
              <Label htmlFor="email">Correo electrónico</Label>
              <InputGroup>
                <EnvelopeIcon aria-hidden="true" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="tu@correo.com"
                />
              </InputGroup>
              <FieldError>{message}</FieldError>
            </TextField>
          );
        }}
      </form.Field>

      <form.Field name="password">
        {(field) => {
          const message = field.state.meta.errors[0]?.message;
          const invalid = Boolean(message);
          return (
            <TextField
              name={field.name}
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              isInvalid={invalid}
            >
              <Label htmlFor="password">Contraseña</Label>
              <InputGroup className="[--input-gutter-end:--spacing(12)]">
                <LockClosedIcon aria-hidden="true" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                />
                <Button
                  type="button"
                  intent="plain"
                  size="sq-sm"
                  aria-label={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                  onPress={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? (
                    <EyeSlashIcon aria-hidden="true" />
                  ) : (
                    <EyeIcon aria-hidden="true" />
                  )}
                </Button>
              </InputGroup>
              <FieldError>{message}</FieldError>
            </TextField>
          );
        }}
      </form.Field>

      {authError ? (
        <Note intent="danger" role="alert">
          {authError}
        </Note>
      ) : null}

      <form.Subscribe
        selector={(state) => ({ isSubmitting: state.isSubmitting })}
      >
        {({ isSubmitting }) => (
          <Button
            type="submit"
            intent="primary"
            size="lg"
            className="mt-2 w-full"
            isDisabled={isSubmitting}
            aria-busy={isSubmitting}
          >
            {isSubmitting ? "Iniciando sesión…" : "Iniciar sesión"}
            {isSubmitting ? (
              <Loader aria-label="Iniciando sesión" data-slot="loader" />
            ) : (
              <ArrowRightIcon aria-hidden="true" />
            )}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
};
