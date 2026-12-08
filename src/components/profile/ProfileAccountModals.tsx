"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { errorToast, successToast } from "@/components/ui/toast";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { PushPermissionState } from "@/lib/push-notifications";
import type { NotificationPreferences } from "@/types/profile";

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        showCloseButton={false}
        className="profile-modal max-w-md sm:max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl gap-4"
      >
        <div className="profile-modal-header">
          <DialogTitle>{title}</DialogTitle>
          <button
            type="button"
            className="profile-icon-button"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={19} />
          </button>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function ChangeEmailModal({
  currentEmail,
  hasPassword = true,
  onClose,
  onEmailChanged,
}: {
  currentEmail: string;
  hasPassword?: boolean;
  onClose: () => void;
  onEmailChanged: (newEmail: string) => Promise<void> | void;
}) {
  const [step, setStep] = useState<"request" | "confirm">("request");
  const [requestedEmail, setRequestedEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const requestForm = useForm<{ newEmail: string; currentPassword: string }>({
    defaultValues: { newEmail: "", currentPassword: "" },
  });

  const confirmForm = useForm<{ code: string }>({
    defaultValues: { code: "" },
  });

  async function handleRequest(values: { newEmail: string; currentPassword: string }) {
    const trimmedEmail = values.newEmail.trim();
    if (!trimmedEmail) {
      setErrorMessage("Please enter a valid new email address.");
      return;
    }

    setErrorMessage(null);
    try {
      const res = await apiFetch("/api/profile/change-email/request", {
        method: "POST",
        body: JSON.stringify({
          newEmail: trimmedEmail,
          currentPassword: values.currentPassword.trim() || null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = data?.message || "Could not send email change code.";
        setErrorMessage(msg);
        errorToast(msg);
        return;
      }

      setRequestedEmail(trimmedEmail);
      successToast(data?.message || `Verification code sent to ${trimmedEmail}.`);
      setStep("confirm");
    } catch {
      const msg = "Network error while requesting email change.";
      setErrorMessage(msg);
      errorToast(msg);
    }
  }

  async function handleConfirm(values: { code: string }) {
    const trimmedCode = values.code.trim();
    if (!trimmedCode) {
      setErrorMessage("Enter the 6-digit verification code sent to your new email.");
      return;
    }

    setErrorMessage(null);
    try {
      const res = await apiFetch("/api/profile/change-email/confirm", {
        method: "POST",
        body: JSON.stringify({
          newEmail: requestedEmail,
          code: trimmedCode,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = data?.message || "Invalid or expired verification code.";
        setErrorMessage(msg);
        errorToast(msg);
        return;
      }

      const updatedEmail = data?.email || requestedEmail;
      successToast(data?.message || "Your email address has been updated.");
      await onEmailChanged(updatedEmail);
      onClose();
    } catch {
      const msg = "Network error while verifying email change.";
      setErrorMessage(msg);
      errorToast(msg);
    }
  }

  const requesting = requestForm.formState.isSubmitting;
  const confirming = confirmForm.formState.isSubmitting;

  return (
    <ModalShell title="Change email address" onClose={onClose}>
      {step === "request" ? (
        <form
          className="profile-modal-form"
          onSubmit={requestForm.handleSubmit(handleRequest)}
        >
          <div className="rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
            Current email: <strong className="text-foreground">{currentEmail}</strong>
          </div>

          <label className="profile-field">
            <span className="profile-field-label">
              <Mail size={15} />
              New email address
            </span>
            <Input
              type="email"
              required
              autoComplete="email"
              placeholder="name@example.com"
              {...requestForm.register("newEmail", { required: true })}
              className="h-10 rounded-xl border border-border bg-background px-3 text-sm"
            />
          </label>

          {hasPassword && (
            <label className="profile-field">
              <span className="profile-field-label">
                <Lock size={15} />
                Current password
              </span>
              <div className="relative flex items-center">
                <Input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="Confirm your current password"
                  {...requestForm.register("currentPassword", { required: hasPassword })}
                  className="h-10 rounded-xl border border-border bg-background px-3 pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-0 top-0 bottom-0 px-3 flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer bg-transparent border-0"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
          )}

          {errorMessage && <small className="profile-field-error">{errorMessage}</small>}

          <p className="profile-help-text">
            We&apos;ll send a verification code to your new address and notify both addresses for security.
          </p>

          <div className="profile-modal-actions">
            <button
              type="button"
              onClick={onClose}
              className="profile-button profile-button-secondary"
              disabled={requesting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="profile-button profile-button-primary"
              disabled={requesting}
            >
              {requesting ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}
              {requesting ? "Sending code..." : "Send verification code"}
            </button>
          </div>
        </form>
      ) : (
        <form
          className="profile-modal-form"
          onSubmit={confirmForm.handleSubmit(handleConfirm)}
        >
          <div className="rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
            Enter the 6-digit code sent to <strong className="text-foreground">{requestedEmail}</strong>.
          </div>

          <label className="profile-field">
            <span className="profile-field-label">Verification code</span>
            <Input
              type="text"
              inputMode="numeric"
              maxLength={10}
              required
              placeholder="6-digit verification code"
              {...confirmForm.register("code", { required: true })}
              className="h-10 rounded-xl border border-border bg-background px-3 text-sm"
            />
          </label>

          {errorMessage && <small className="profile-field-error">{errorMessage}</small>}

          <div className="profile-modal-actions">
            <button
              type="button"
              onClick={() => {
                setStep("request");
                setErrorMessage(null);
              }}
              className="profile-button profile-button-secondary"
              disabled={confirming}
            >
              Back
            </button>
            <button
              type="submit"
              className="profile-button profile-button-primary"
              disabled={confirming}
            >
              {confirming ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
              {confirming ? "Updating email..." : "Confirm email change"}
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}

export function DeleteAccountModal({
  email,
  hasPassword = true,
  onClose,
  onDeleted,
}: {
  email: string;
  hasPassword?: boolean;
  onClose: () => void;
  onDeleted: () => Promise<void> | void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    watch,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<{ currentPassword: string; confirmationText: string }>({
    defaultValues: { currentPassword: "", confirmationText: "" },
  });

  const confirmationText = watch("confirmationText");
  const currentPassword = watch("currentPassword");

  const canSubmit =
    confirmationText.trim().toUpperCase() === "DELETE" &&
    (!hasPassword || currentPassword.trim().length > 0) &&
    !isSubmitting;

  async function handleDelete(values: {
    currentPassword: string;
    confirmationText: string;
  }) {
    if (!canSubmit) return;

    setErrorMessage(null);
    try {
      const res = await apiFetch("/api/profile/delete-account", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: values.currentPassword.trim() || null,
          confirmationText: values.confirmationText.trim().toUpperCase(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = data?.message || "Could not delete your account.";
        setErrorMessage(msg);
        errorToast(msg);
        return;
      }

      successToast(data?.message || "Your account has been permanently deleted.");
      onClose();
      await onDeleted();
    } catch {
      const msg = "Network error while deleting your account.";
      setErrorMessage(msg);
      errorToast(msg);
    }
  }

  return (
    <ModalShell title="Delete account" onClose={onClose}>
      <form className="profile-modal-form" onSubmit={handleSubmit(handleDelete)}>
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle size={15} />
            Permanent action
          </div>
          <p className="leading-relaxed">
            Deleting <strong>{email}</strong> permanently removes your profile, personal data, and session access.
            A final security alert will be sent to your inbox.
          </p>
        </div>

        {hasPassword && (
          <label className="profile-field">
            <span className="profile-field-label">
              <Lock size={15} />
              Current password
            </span>
            <div className="relative flex items-center">
              <Input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                {...register("currentPassword")}
                className="h-10 rounded-xl border border-border bg-background px-3 pr-10 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-0 top-0 bottom-0 px-3 flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer bg-transparent border-0"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>
        )}

        <label className="profile-field">
          <span className="profile-field-label">Type DELETE to confirm</span>
          <Input
            type="text"
            required
            placeholder="DELETE"
            {...register("confirmationText")}
            className="h-10 rounded-xl border border-border bg-background px-3 text-sm"
          />
        </label>

        {errorMessage && <small className="profile-field-error">{errorMessage}</small>}

        <div className="profile-modal-actions">
          <button
            type="button"
            onClick={onClose}
            className="profile-button profile-button-secondary"
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="profile-danger-button"
          >
            {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
            {isSubmitting ? "Deleting..." : "Permanently delete account"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function NotificationPreferenceSwitches({
  preferences,
  onChange,
  pushPermission,
  pushBusy,
  onEnableBrowserPush,
  onSendTestPush,
  compact = false,
}: {
  preferences: NotificationPreferences;
  onChange: (next: NotificationPreferences) => void;
  pushPermission: PushPermissionState;
  pushBusy: boolean;
  onEnableBrowserPush: () => void;
  onSendTestPush: () => void;
  compact?: boolean;
}) {
  const rows: {
    key: keyof Omit<NotificationPreferences, "securityAlerts">;
    label: string;
    hint?: string;
  }[] = [
    {
      key: "emailNotificationsEnabled",
      label: "Email notifications",
      hint: "Booking receipts, stay reminders & promotional emails",
    },
    {
      key: "pushNotificationsEnabled",
      label: "Push notifications",
      hint: "Real-time browser & in-app push alerts",
    },
    { key: "bookingUpdates", label: "Booking updates" },
    { key: "reviewReminders", label: "Review reminders" },
    { key: "promotionalOffers", label: "Promotional offers" },
  ];

  return (
    <div className="space-y-1">
      {rows.map((row) => (
        <label key={row.key} className="profile-switch-row">
          <div>
            <span>{row.label}</span>
            {!compact && row.hint && (
              <p className="text-[11px] text-muted-foreground font-normal">{row.hint}</p>
            )}
          </div>
          <Switch
            checked={Boolean(preferences[row.key])}
            onCheckedChange={(checked) =>
              onChange({
                ...preferences,
                securityAlerts: true,
                [row.key]: checked,
              })
            }
          />
        </label>
      ))}

      <label className="profile-switch-row opacity-80 cursor-not-allowed">
        <div className="flex items-center gap-1.5">
          <span>Security alerts</span>
          <Lock size={12} className="text-muted-foreground" />
        </div>
        <Switch checked disabled />
      </label>

      {preferences.pushNotificationsEnabled && (
        <div className="mt-2 rounded-xl border border-border/70 bg-muted/30 p-3 text-xs space-y-2">
          {pushPermission === "unsupported" ? (
            <p className="text-muted-foreground">
              Browser push alerts are not supported in this browser; in-app live alerts remain active.
            </p>
          ) : pushPermission === "denied" ? (
            <p className="text-amber-600 dark:text-amber-400">
              Browser notification permission is blocked. Enable notifications for this site in your browser settings.
            </p>
          ) : pushPermission === "granted" ? (
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                <BellRing size={13} />
                Browser push active
              </span>
              <button
                type="button"
                disabled={pushBusy}
                onClick={onSendTestPush}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium hover:bg-muted transition cursor-pointer disabled:opacity-50"
              >
                {pushBusy ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
                Test push
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-muted-foreground">Allow alerts on this device</span>
              <button
                type="button"
                disabled={pushBusy}
                onClick={onEnableBrowserPush}
                className="inline-flex items-center gap-1 rounded-lg bg-primary text-primary-foreground px-2.5 py-1 text-[11px] font-semibold hover:opacity-90 transition cursor-pointer disabled:opacity-50"
              >
                {pushBusy ? <Loader2 size={12} className="animate-spin" /> : <BellRing size={12} />}
                Enable browser alerts
              </button>
            </div>
          )}
        </div>
      )}

      <p className="profile-switch-note">
        <ShieldCheck size={14} /> Security and verification notifications are
        always active.
      </p>
    </div>
  );
}
