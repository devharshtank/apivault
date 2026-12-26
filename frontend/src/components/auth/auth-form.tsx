"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/features/auth/auth-context";
import { PASSWORD_MAX, validateEmail, validatePassword } from "@/features/auth/validation";
import { trackEvent } from "@/lib/analytics";

type Mode = "login" | "register";

interface FieldErrors {
  email: string | null;
  password: string | null;
}

const COPY = {
  login: {
    title: "Welcome back",
    subtitle: "Sign in to your workspace.",
    submit: "Sign in",
    pending: "Signing in…",
    switchPrompt: "New to PUSHAN?",
    switchLabel: "Create an account",
    switchHref: "/register",
  },
  register: {
    title: "Create your account",
    subtitle: "Start testing APIs in a private workspace.",
    submit: "Create account",
    pending: "Creating account…",
    switchPrompt: "Already have an account?",
    switchLabel: "Sign in",
    switchHref: "/login",
  },
} as const;

export function AuthForm({ mode }: { mode: Mode }) {
  const copy = COPY[mode];
  const router = useRouter();
  const { login, register } = useAuth();
  const id = useId();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({ email: null, password: null });
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const emailErrorId = `${id}-email-error`;
  const passwordErrorId = `${id}-password-error`;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setApiError(null);

    const next: FieldErrors = {
      email: validateEmail(email),
      password: validatePassword(password),
    };
    setErrors(next);
    if (next.email) return emailRef.current?.focus();
    if (next.password) return passwordRef.current?.focus();

    setSubmitting(true);
    const credentials = { email: email.trim(), password };
    try {
      if (mode === "login") {
        // On success the route guard moves the user on to the workspace.
        await login(credentials);
        trackEvent("login");
        setPassword("");
        return;
      }
      await register(credentials);
      trackEvent("sign_up");
      setPassword("");
      toast.success("Account created. Sign in to continue.");
      router.push("/login");
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Something went wrong. Try again.");
      setSubmitting(false);
    }
  }

  return (
    <div>
      <h1 className="font-display text-4xl leading-tight">{copy.title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{copy.subtitle}</p>

      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
        {apiError ? <ErrorState message={apiError} /> : null}

        <div className="space-y-1.5">
          <Label htmlFor={`${id}-email`}>Email</Label>
          <Input
            ref={emailRef}
            id={`${id}-email`}
            type="email"
            inputMode="email"
            autoComplete="email"
            autoFocus
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            onBlur={() => email && setErrors((current) => ({ ...current, email: validateEmail(email) }))}
            placeholder="you@example.com"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? emailErrorId : undefined}
            disabled={submitting}
            className="h-10 md:text-sm"
          />
          {errors.email ? (
            <p id={emailErrorId} className="text-xs text-danger">
              {errors.email}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${id}-password`}>Password</Label>
          <div className="relative">
            <Input
              ref={passwordRef}
              id={`${id}-password`}
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              onBlur={() =>
                password && setErrors((current) => ({ ...current, password: validatePassword(password) }))
              }
              maxLength={PASSWORD_MAX + 1}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? passwordErrorId : `${id}-password-hint`}
              disabled={submitting}
              className="h-10 pr-10 md:text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute top-1/2 right-1.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.password ? (
            <p id={passwordErrorId} className="text-xs text-danger">
              {errors.password}
            </p>
          ) : mode === "register" ? (
            <p id={`${id}-password-hint`} className="text-xs text-subtle">
              At least 8 characters.
            </p>
          ) : (
            <span id={`${id}-password-hint`} className="sr-only">
              Your account password
            </span>
          )}
        </div>

        <Button type="submit" size="lg" disabled={submitting} className="h-11 w-full">
          {submitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
          {submitting ? copy.pending : copy.submit}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        {copy.switchPrompt}{" "}
        <Link
          href={copy.switchHref}
          className="font-medium text-foreground underline underline-offset-4 hover:text-primary-hover"
        >
          {copy.switchLabel}
        </Link>
      </p>
    </div>
  );
}
