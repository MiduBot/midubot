import {
  ArrowRightIcon,
  EnvelopeIcon,
  EyeIcon,
  EyeSlashIcon,
  LockClosedIcon,
} from "@heroicons/react/24/outline";
import {
  Alert,
  Button,
  FieldError,
  InputGroup,
  Label,
  Spinner,
  TextField,
  toast,
} from "@heroui/react";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";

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
              fullWidth
              name={field.name}
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              isInvalid={invalid}
            >
              <Label htmlFor="email">Correo electrónico</Label>
              <InputGroup fullWidth>
                <InputGroup.Prefix>
                  <EnvelopeIcon
                    aria-hidden="true"
                    className="text-muted size-4"
                  />
                </InputGroup.Prefix>
                <InputGroup.Input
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
              fullWidth
              name={field.name}
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              isInvalid={invalid}
            >
              <Label htmlFor="password">Contraseña</Label>
              <InputGroup fullWidth>
                <InputGroup.Prefix>
                  <LockClosedIcon
                    aria-hidden="true"
                    className="text-muted size-4"
                  />
                </InputGroup.Prefix>
                <InputGroup.Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                />
                <InputGroup.Suffix className="pe-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    isIconOnly
                    aria-label={
                      showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                    }
                    onPress={() => setShowPassword((visible) => !visible)}
                  >
                    {showPassword ? (
                      <EyeSlashIcon aria-hidden="true" className="size-4" />
                    ) : (
                      <EyeIcon aria-hidden="true" className="size-4" />
                    )}
                  </Button>
                </InputGroup.Suffix>
              </InputGroup>
              <FieldError>{message}</FieldError>
            </TextField>
          );
        }}
      </form.Field>

      {authError ? (
        <Alert status="danger" role="alert">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{authError}</Alert.Title>
          </Alert.Content>
        </Alert>
      ) : null}

      <form.Subscribe
        selector={(state) => ({ isSubmitting: state.isSubmitting })}
      >
        {({ isSubmitting }) => (
          <Button
            type="submit"
            size="lg"
            fullWidth
            className="mt-2"
            isPending={isSubmitting}
            aria-busy={isSubmitting}
          >
            {({ isPending }) => (
              <>
                {isPending ? "Iniciando sesión…" : "Iniciar sesión"}
                {isPending ? (
                  <Spinner color="current" size="sm" />
                ) : (
                  <ArrowRightIcon aria-hidden="true" className="size-4" />
                )}
              </>
            )}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
};
