"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { FiEye, FiEyeOff, FiLock, FiUser, FiShield, FiArrowLeft } from "react-icons/fi";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SocialAuthButtons } from "./social-auth-buttons";
import { apiFetch } from "@/lib/api";
import { errorToast, infoToast, successToast } from "@/components/ui/toast";
import { useAuth } from "@/providers/AuthContext";

export interface LoginFormValues {
  Email: string;
  Password: string;
  RememberMe: boolean;
}

interface LoginModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSwitchToRegister: () => void;
}

export function LoginModal({
  open,
  onOpenChange,
  onSwitchToRegister,
}: LoginModalProps) {
  const { refreshUser } = useAuth();
  const [showPassword, setShowPassword] = React.useState(false);
  const [requiresTwoFactor, setRequiresTwoFactor] = React.useState(false);
  const [twoFactorUserId, setTwoFactorUserId] = React.useState("");
  const [maskedEmail, setMaskedEmail] = React.useState("");
  const [twoFactorCode, setTwoFactorCode] = React.useState("");
  const [twoFactorLoading, setTwoFactorLoading] = React.useState(false);
  const [resendingCode, setResendingCode] = React.useState(false);
  const [rememberMeVal, setRememberMeVal] = React.useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    mode: "onBlur",
    defaultValues: {
      Email: "",
      Password: "",
      RememberMe: false,
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const response = await apiFetch("/api/auth/login?useCookies=true", {
        method: "POST",
        body: JSON.stringify(values),
      });

      const data = await response.json();

      if (!response.ok) {
        errorToast(
          data.message ?? "Invalid email or password.",
          "Please check your credentials and try again.",
        );
        return;
      }

      if (data.requiresTwoFactor) {
        setRequiresTwoFactor(true);
        setTwoFactorUserId(data.userId);
        setMaskedEmail(data.maskedEmail || data.email || "");
        setRememberMeVal(values.RememberMe);
        setTwoFactorCode("");
        successToast("Two-Factor Verification Required", data.message || "Please enter the 6-digit code sent to your email.");
        return;
      }

      await refreshUser();

      successToast("Login successful.", "Welcome back to Velora.");
      onOpenChange(false);
      reset();
    } catch {
      errorToast(
        "Unable to connect to the server.",
        "Please try again in a moment.",
      );
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!twoFactorCode.trim() || twoFactorCode.trim().length < 6) {
      errorToast("Code Required", "Please enter the full 6-digit verification code.");
      return;
    }

    setTwoFactorLoading(true);
    try {
      const response = await apiFetch("/api/auth/login-2fa", {
        method: "POST",
        body: JSON.stringify({
          userId: twoFactorUserId,
          code: twoFactorCode.trim(),
          rememberMe: rememberMeVal,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        errorToast("Verification Failed", data.message || "Invalid or expired verification code.");
        return;
      }

      await refreshUser();
      successToast("Login successful", "Two-factor verification confirmed.");
      onOpenChange(false);
      reset();
      setRequiresTwoFactor(false);
      setTwoFactorCode("");
    } catch {
      errorToast("Unable to connect to the server.", "Please try again in a moment.");
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const handleResend2FA = async () => {
    setResendingCode(true);
    try {
      const response = await apiFetch("/api/auth/resend-2fa", {
        method: "POST",
        body: JSON.stringify({ userId: twoFactorUserId }),
      });
      const data = await response.json();
      if (!response.ok) {
        errorToast("Error", data.message || "Failed to resend code.");
        return;
      }
      successToast("Code Resent", data.message || "A new 6-digit code has been sent to your email.");
    } catch {
      errorToast("Error", "Failed to resend verification code.");
    } finally {
      setResendingCode(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen);
        if (!nextOpen) {
          reset();
          setShowPassword(false);
          setRequiresTwoFactor(false);
          setTwoFactorCode("");
        }
      }}
    >
      <DialogContent className="w-[calc(100%-1.5rem)] max-w-md gap-0 overflow-hidden rounded-2xl border-border bg-background p-0 shadow-2xl sm:w-full">
        <div className="h-1.5 w-full bg-primary" />

        <div className="max-h-[90vh] overflow-y-auto p-5 sm:p-7">
          {requiresTwoFactor ? (
            <div>
              <DialogHeader className="mb-6 text-center">
                <div className="flex mx-auto mb-4 h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary shadow-sm">
                  <FiShield className="h-6 w-6" />
                </div>

                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                  Two-Factor Security
                </p>

                <DialogTitle className="hotel-display text-2xl font-semibold tracking-tight sm:text-3xl">
                  Verification Code
                </DialogTitle>

                <DialogDescription className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                  A 6-digit verification code has been sent to{" "}
                  <strong className="text-foreground">{maskedEmail || "your email"}</strong>.
                  Please check your inbox (and spam folder) and enter it below to complete sign-in.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleVerify2FA} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-2fa-code" className="text-xs font-medium">
                    6-Digit Code
                  </Label>
                  <Input
                    id="login-2fa-code"
                    type="text"
                    maxLength={6}
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    autoFocus
                    className="h-12 text-center font-mono text-xl tracking-[0.3em] rounded-xl"
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="h-11 w-full rounded-xl"
                  disabled={twoFactorLoading || twoFactorCode.length < 6}
                >
                  {twoFactorLoading ? "Verifying..." : "Verify & Sign In"}
                </Button>

                <div className="flex items-center justify-between pt-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setRequiresTwoFactor(false);
                      setTwoFactorCode("");
                    }}
                    className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <FiArrowLeft className="h-3.5 w-3.5" />
                    Back to login
                  </button>

                  <button
                    type="button"
                    onClick={handleResend2FA}
                    disabled={resendingCode}
                    className="font-medium text-primary hover:text-primary/80 transition-colors"
                  >
                    {resendingCode ? "Sending..." : "Resend code"}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div>
              <DialogHeader className="mb-6 text-center">
                <div className="flex mx-auto mb-4 h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-transform duration-300 group-hover:scale-105">
                  <span className=" hotel-display text-lg font-semibold">V</span>
                </div>

                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                  Velora Hotels
                </p>

                <DialogTitle className="hotel-display text-2xl font-semibold tracking-tight sm:text-3xl">
                  Welcome back
                </DialogTitle>

                <DialogDescription className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                  Sign in to manage your reservations, stays, and personalized hotel
                  experience.
                </DialogDescription>
              </DialogHeader>

              <form
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                className="space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>

                  <div className="relative">
                    <FiUser
                      className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="login-email"
                      type="text"
                      placeholder="you@example.com"
                      autoComplete="email"
                      aria-invalid={!!errors.Email}
                      className="h-11 rounded-xl pl-10"
                      {...register("Email", {
                        required: "Enter your email.",
                      })}
                    />
                  </div>

                  {errors.Email && (
                    <p className="text-sm text-destructive">
                      {errors.Email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="login-password">Password</Label>
                    <button
                      type="button"
                      className="text-xs font-medium text-primary transition-colors hover:text-primary/80"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        infoToast(
                          "Password Recovery",
                          "Once signed in, change or reset your password in Profile -> Security. Locked out? Contact Reception via the Contact page for administrator assistance.",
                        );
                      }}
                    >
                      Forgot password?
                    </button>
                  </div>

                  <div className="relative">
                    <FiLock
                      className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />

                    <Input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      aria-invalid={!!errors.Password}
                      className="h-11 rounded-xl pl-10 pr-11"
                      {...register("Password", {
                        required: "Enter your password.",
                      })}
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-r-xl text-muted-foreground transition-colors hover:text-foreground"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? (
                        <FiEyeOff className="size-4" />
                      ) : (
                        <FiEye className="size-4" />
                      )}
                    </button>
                  </div>

                  {errors.Password && (
                    <p className="text-sm text-destructive">
                      {errors.Password.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Controller
                    name="RememberMe"
                    control={control}
                    render={({ field }) => (
                      <Checkbox
                        id="login-remember"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    )}
                  />
                  <Label
                    htmlFor="login-remember"
                    className="cursor-pointer text-sm font-normal text-muted-foreground"
                  >
                    Keep me signed in
                  </Label>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="h-11 w-full rounded-xl"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Signing in…" : "Sign in to Velora"}
                </Button>
              </form>

              <SocialAuthButtons />

              <p className="mt-5 text-center text-sm text-muted-foreground">
                New to Velora?{" "}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onSwitchToRegister}
                  className="font-semibold text-primary transition-colors hover:text-primary/80"
                >
                  Create an account
                </button>
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
