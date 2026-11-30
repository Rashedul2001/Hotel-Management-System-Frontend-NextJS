"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { useReactToPrint } from "react-to-print";
import {
  FileText,
  Loader2,
  Printer,
  RotateCcw,
  Save,
  ShieldCheck,
} from "lucide-react";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect } from "@/components/ui/app-select";
import { errorToast, successToast } from "@/components/ui/toast";
import {
  BookingConfirmationSheet,
  type PrintableBookingData,
} from "@/components/hotel/booking-confirmation-template";
import {
  DEFAULT_CONFIRMATION_PRINT_TEMPLATE,
  getConfirmationPrintTemplate,
  resetConfirmationPrintTemplate,
  updateConfirmationPrintTemplate,
  type ConfirmationPrintTemplateConfig,
  type HotelInfoResponse,
  type PrintTemplateAccentTone,
  type PrintTemplateLayoutStyle,
} from "@/lib/settings-api";
import { formatBdDateTime } from "@/lib/date-utils";

interface Props {
  hotelInfo: HotelInfoResponse;
}

const SAMPLE_PREVIEW_BOOKING: PrintableBookingData = {
  id: "sample-folio-001",
  confirmationNumber: "VLR-2026-0842",
  roomId: "101",
  roomName: "Velora Grand Ocean Suite",
  roomCategory: "Signature Suite",
  checkIn: "2026-12-15",
  checkOut: "2026-12-18",
  guests: 2,
  guestName: "Nafisa Chowdhury",
  guestNidNumber: "1994269182041",
  guestEmail: "nafisa.chowdhury@example.com",
  guestPhone: "+880 1711-000842",
  arrivalTime: "2:30 PM",
  total: 68400,
  paymentStatus: "Paid",
  paymentMethod: "SSLCommerz (Card / Mobile Banking)",
  status: "Confirmed",
  specialRequests: "High-floor quiet suite with early airport pickup request.",
  nights: 3,
};

const LAYOUT_STYLE_OPTIONS = [
  { value: "editorial", label: "Editorial Standard" },
  { value: "executive", label: "Executive Framed Folio" },
  { value: "compact", label: "Compact Receipt" },
];

const ACCENT_TONE_OPTIONS = [
  { value: "slate", label: "Classic Charcoal" },
  { value: "emerald", label: "Velora Emerald" },
  { value: "amber", label: "Warm Gold" },
];

const TEMPLATE_SECTION_OPTIONS: ReadonlyArray<{
  key: keyof Pick<
    ConfirmationPrintTemplateConfig,
    | "showHotelContact"
    | "showGuestNid"
    | "showPriceBreakdown"
    | "showSpecialRequests"
    | "showCancellationPolicy"
  >;
  label: string;
  description: string;
}> = [
  {
    key: "showHotelContact",
    label: "Hotel Address & Desk Contact",
    description: "Display property address, concierge phone, and email strip.",
  },
  {
    key: "showGuestNid",
    label: "Guest NID Number",
    description: "Include verified guest national ID field under Primary Guest.",
  },
  {
    key: "showPriceBreakdown",
    label: "Price & Settlement Summary",
    description: "Show total stay charge, payment method, and settlement badge.",
  },
  {
    key: "showSpecialRequests",
    label: "Special Requests Notes",
    description: "Print guest preference notes when present on the booking.",
  },
  {
    key: "showCancellationPolicy",
    label: "Cancellation Policy Summary",
    description: "Include Velora standard refund & cancellation policy reminder.",
  },
];

function stripResponseMeta(
  data: ConfirmationPrintTemplateConfig
): ConfirmationPrintTemplateConfig {
  return {
    layoutStyle: data.layoutStyle,
    documentTitle: data.documentTitle,
    headerSubnote: data.headerSubnote,
    accentTone: data.accentTone,
    footerMessage: data.footerMessage,
    showHotelContact: data.showHotelContact,
    showGuestNid: data.showGuestNid,
    showPriceBreakdown: data.showPriceBreakdown,
    showSpecialRequests: data.showSpecialRequests,
    showCancellationPolicy: data.showCancellationPolicy,
  };
}

export function ConfirmationTemplateTab({ hotelInfo }: Props) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isCustomized, setIsCustomized] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const form = useForm<ConfirmationPrintTemplateConfig>({
    defaultValues: DEFAULT_CONFIRMATION_PRINT_TEMPLATE,
  });

  const watchedValues = useWatch({ control: form.control });
  const liveTemplate: ConfirmationPrintTemplateConfig = {
    ...DEFAULT_CONFIRMATION_PRINT_TEMPLATE,
    ...watchedValues,
  };

  const previewSheetRef = useRef<HTMLDivElement>(null);

  const triggerTestPrint = useReactToPrint({
    contentRef: previewSheetRef,
    documentTitle: `Velora-Template-Preview-${liveTemplate.layoutStyle}`,
  });

  useEffect(() => {
    let active = true;
    void getConfirmationPrintTemplate()
      .then((res) => {
        if (!active) return;
        form.reset(stripResponseMeta(res));
        setIsCustomized(Boolean(res.isCustomized));
        setUpdatedAt(res.updatedAt ?? null);
      })
      .catch((err) => {
        if (!active) return;
        errorToast(
          "Template Load Error",
          err instanceof Error ? err.message : "Could not load print template settings."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [form]);

  async function handleSaveTemplate(values: ConfirmationPrintTemplateConfig) {
    if (!values.documentTitle.trim()) {
      errorToast("Validation Error", "Document title is required.");
      return;
    }

    setSaving(true);
    try {
      const saved = await updateConfirmationPrintTemplate({
        ...values,
        documentTitle: values.documentTitle.trim(),
        headerSubnote: values.headerSubnote.trim(),
        footerMessage: values.footerMessage.trim(),
      });
      form.reset(stripResponseMeta(saved));
      setIsCustomized(Boolean(saved.isCustomized));
      setUpdatedAt(saved.updatedAt ?? null);
      successToast(
        "Print Template Saved",
        saved.message || "All guest confirmation downloads now use this official template."
      );
    } catch (err) {
      errorToast(
        "Save Failed",
        err instanceof Error ? err.message : "Unable to update print template."
      );
    } finally {
      setSaving(false);
    }
  }

  async function confirmResetTemplate() {
    setResetting(true);
    try {
      const resetRes = await resetConfirmationPrintTemplate();
      form.reset(stripResponseMeta(resetRes));
      setIsCustomized(false);
      setUpdatedAt(null);
      successToast(
        "Template Reset",
        resetRes.message || "Confirmation print template restored to factory defaults."
      );
      setIsResetConfirmOpen(false);
    } catch (err) {
      errorToast(
        "Reset Failed",
        err instanceof Error ? err.message : "Unable to reset print template."
      );
    } finally {
      setResetting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-border bg-card py-20 text-sm text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" />
        Loading confirmation print template...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Admin Template Settings Form */}
        <form
          onSubmit={form.handleSubmit(handleSaveTemplate)}
          className="xl:col-span-5 rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5 h-fit"
        >
          <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="font-semibold text-base text-foreground flex items-center gap-2">
                <FileText className="size-4 text-primary" />
                Official Confirmation Template
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Customize the printable confirmation sheet downloaded by guests on booking pages.
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                isCustomized
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {isCustomized ? "Custom Active" : "Default"}
            </span>
          </div>

          <div className="rounded-xl bg-muted/40 border border-border p-3 text-xs flex items-start gap-2.5">
            <ShieldCheck className="size-4 text-primary shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-muted-foreground">
              <p className="font-medium text-foreground">Admin-Managed Branding</p>
              <p>
                Changes apply globally whenever any guest downloads their reservation confirmation.
              </p>
              {updatedAt && (
                <p className="text-[11px]">Last updated: {formatBdDateTime(updatedAt)}</p>
              )}
            </div>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Document Title
              </label>
              <Input
                type="text"
                maxLength={120}
                required
                {...form.register("documentTitle", { required: true })}
                className="h-10 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-foreground shadow-none"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Header Subnote (Optional)
              </label>
              <Input
                type="text"
                maxLength={180}
                placeholder="e.g. Concierge Direct Desk • 24/7 Guest Support"
                {...form.register("headerSubnote")}
                className="h-10 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-foreground shadow-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Layout Style
                </label>
                <Controller
                  control={form.control}
                  name="layoutStyle"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={(v) => field.onChange(v as PrintTemplateLayoutStyle)}
                      options={LAYOUT_STYLE_OPTIONS}
                      className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                    />
                  )}
                />
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Accent Color
                </label>
                <Controller
                  control={form.control}
                  name="accentTone"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={(v) => field.onChange(v as PrintTemplateAccentTone)}
                      options={ACCENT_TONE_OPTIONS}
                      className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                    />
                  )}
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Footer Note
              </label>
              <Textarea
                rows={3}
                maxLength={500}
                {...form.register("footerMessage")}
                className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground shadow-none"
              />
            </div>

            <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
              <p className="font-semibold uppercase tracking-wider text-[11px] text-muted-foreground">
                Included Folio Sections
              </p>
              <div className="space-y-2.5">
                {TEMPLATE_SECTION_OPTIONS.map((item) => (
                  <label
                    key={item.key}
                    className="flex items-start gap-2.5 cursor-pointer select-none"
                  >
                    <Controller
                      control={form.control}
                      name={item.key}
                      render={({ field }) => (
                        <Checkbox
                          checked={Boolean(field.value)}
                          onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                          className="mt-0.5"
                        />
                      )}
                    />
                    <span>
                      <span className="block font-medium text-foreground">
                        {item.label}
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        {item.description}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-border">
            <button
              type="button"
              disabled={saving || resetting || !isCustomized}
              onClick={() => setIsResetConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition disabled:opacity-50"
            >
              {resetting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <RotateCcw className="size-3.5" />
              )}
              Reset Default
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => triggerTestPrint()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted transition"
              >
                <Printer className="size-3.5" />
                Test Print
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-90 transition disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="size-3.5" />
                    Save Template
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Live Folio Document Preview */}
        <div className="xl:col-span-7 rounded-2xl border border-border bg-muted/30 p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Live Guest Confirmation Preview
              </h3>
              <p className="text-xs text-muted-foreground">
                Real-time preview rendered with Hotel Velora profile &amp; sample booking folio.
              </p>
            </div>
            <span className="rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
              {liveTemplate.layoutStyle.toUpperCase()} &bull; {liveTemplate.accentTone.toUpperCase()}
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-white shadow-sm">
            <BookingConfirmationSheet
              ref={previewSheetRef}
              booking={SAMPLE_PREVIEW_BOOKING}
              hotelInfo={hotelInfo}
              template={liveTemplate}
            />
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={isResetConfirmOpen}
        title="Reset Confirmation Print Template"
        description="Restore Hotel Velora's default confirmation layout, colors, header note, and visible sections? Guests will immediately receive the default template when downloading confirmations."
        confirmText="Reset Template"
        isLoading={resetting}
        onConfirm={confirmResetTemplate}
        onClose={() => setIsResetConfirmOpen(false)}
      />
    </div>
  );
}
