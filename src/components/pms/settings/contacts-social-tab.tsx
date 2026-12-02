"use client";

import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import {
  Building2,
  Clock,
  Globe,
  Loader2,
  Mail,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Share2,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { errorToast, successToast } from "@/components/ui/toast";
import {
  getHotelInfo,
  updateHotelInfo,
  type DirectDepartmentContact,
  type HotelInfoResponse,
  type HotelSocialLinks,
} from "@/lib/settings-api";
import {
  DEFAULT_DIRECT_DEPARTMENTS,
  DEFAULT_HOTEL_INFO,
  DEFAULT_SOCIAL_LINKS,
} from "@/lib/public-hotel-api";

interface ContactsFormValues {
  phone: string;
  email: string;
  frontDeskPhone: string;
  frontDeskEmail: string;
  privacyEmail: string;
  supportEmail: string;
  fallbackGuestEmail: string;
  fallbackGuestPhone: string;
  frontDeskHours: string;
  conciergeHours: string;
  directDepartments: DirectDepartmentContact[];
  socialLinks: HotelSocialLinks;
}

interface Props {
  hotelInfo: HotelInfoResponse;
  onSaved: (updated: HotelInfoResponse) => void;
}

function toFormValues(info: HotelInfoResponse): ContactsFormValues {
  return {
    phone: info.phone || DEFAULT_HOTEL_INFO.phone,
    email: info.email || DEFAULT_HOTEL_INFO.email,
    frontDeskPhone: info.frontDeskPhone || DEFAULT_HOTEL_INFO.frontDeskPhone || "",
    frontDeskEmail: info.frontDeskEmail || DEFAULT_HOTEL_INFO.frontDeskEmail || "",
    privacyEmail: info.privacyEmail || DEFAULT_HOTEL_INFO.privacyEmail || "",
    supportEmail: info.supportEmail || DEFAULT_HOTEL_INFO.supportEmail || "",
    fallbackGuestEmail: info.fallbackGuestEmail || DEFAULT_HOTEL_INFO.fallbackGuestEmail || "",
    fallbackGuestPhone: info.fallbackGuestPhone || DEFAULT_HOTEL_INFO.fallbackGuestPhone || "",
    frontDeskHours: info.frontDeskHours || DEFAULT_HOTEL_INFO.frontDeskHours || "",
    conciergeHours: info.conciergeHours || DEFAULT_HOTEL_INFO.conciergeHours || "",
    directDepartments:
      info.directDepartments && info.directDepartments.length > 0
        ? info.directDepartments.map((d) => ({ ...d }))
        : DEFAULT_DIRECT_DEPARTMENTS.map((d) => ({ ...d })),
    socialLinks: {
      instagram: info.socialLinks?.instagram ?? DEFAULT_SOCIAL_LINKS.instagram,
      facebook: info.socialLinks?.facebook ?? DEFAULT_SOCIAL_LINKS.facebook,
      twitter: info.socialLinks?.twitter ?? DEFAULT_SOCIAL_LINKS.twitter,
      linkedin: info.socialLinks?.linkedin ?? DEFAULT_SOCIAL_LINKS.linkedin,
      youtube: info.socialLinks?.youtube ?? DEFAULT_SOCIAL_LINKS.youtube,
    },
  };
}

export function ContactsSocialTab({ hotelInfo, onSaved }: Props) {
  const [saving, setSaving] = useState(false);

  const form = useForm<ContactsFormValues>({
    defaultValues: toFormValues(hotelInfo),
  });

  const { fields, append, remove, replace } = useFieldArray({
    control: form.control,
    name: "directDepartments",
  });

  useEffect(() => {
    form.reset(toFormValues(hotelInfo));
  }, [hotelInfo, form]);

  const handleSave = async (values: ContactsFormValues) => {
    try {
      setSaving(true);
      await updateHotelInfo({
        phone: values.phone,
        email: values.email,
        frontDeskPhone: values.frontDeskPhone,
        frontDeskEmail: values.frontDeskEmail,
        privacyEmail: values.privacyEmail,
        supportEmail: values.supportEmail,
        fallbackGuestEmail: values.fallbackGuestEmail,
        fallbackGuestPhone: values.fallbackGuestPhone,
        frontDeskHours: values.frontDeskHours,
        conciergeHours: values.conciergeHours,
        directDepartments: values.directDepartments,
        socialLinks: values.socialLinks,
      });

      const fresh = await getHotelInfo();
      onSaved(fresh);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("velora:hotel-info-updated"));
      }
      successToast("Departments, contacts & social links updated successfully.");
    } catch (err: unknown) {
      errorToast(
        err instanceof Error ? err.message : "Failed to save departments and contact settings."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(handleSave)} className="space-y-6 max-w-4xl">
      {/* 1. Core Contact Emails & Desk Channels */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Mail className="size-5 text-primary" />
              Official Email Addresses & Desk Contacts
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Centralizes all hotel emails, phone lines, footer links, privacy officer contact, and email template footers.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Main Hotel / Concierge Phone</label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input {...form.register("phone")} className="pl-9" placeholder="+880 1700-000000" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Main Concierge Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input type="email" {...form.register("email")} className="pl-9" placeholder="concierge@hotelvelora.com" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Front Desk Phone</label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input {...form.register("frontDeskPhone")} className="pl-9" placeholder="+880 1700-000001" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Front Desk Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input type="email" {...form.register("frontDeskEmail")} className="pl-9" placeholder="frontdesk@velorahotels.com" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-primary" />
              Privacy Officer Email
            </label>
            <Input type="email" {...form.register("privacyEmail")} placeholder="privacy@velorahotels.com" />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Internal Staff / Support Fallback Email</label>
            <Input type="email" {...form.register("supportEmail")} placeholder="staff@hotelvelora.com" />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Walk-In / Gateway Fallback Guest Email</label>
            <Input type="email" {...form.register("fallbackGuestEmail")} placeholder="guest@velorahotels.com" />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Walk-In / Gateway Fallback Guest Phone</label>
            <Input {...form.register("fallbackGuestPhone")} placeholder="+880 1700-000000" />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Clock className="size-3.5 text-primary" />
              Front Desk Operating Hours
            </label>
            <Input {...form.register("frontDeskHours")} placeholder="Front Desk: 24 Hours / 7 Days" />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Clock className="size-3.5 text-primary" />
              Concierge Desk Hours
            </label>
            <Input {...form.register("conciergeHours")} placeholder="Concierge: 7:00 AM – 10:00 PM" />
          </div>
        </div>
      </div>

      {/* 2. Direct Departments Directory */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Building2 className="size-5 text-primary" />
              Direct Departments Directory
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Displayed on the public Contact page under &ldquo;Direct Departments&rdquo; so guests can reach each hotel desk directly.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => replace(DEFAULT_DIRECT_DEPARTMENTS.map((d) => ({ ...d })))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <RotateCcw className="size-3.5" />
              Restore Defaults
            </button>
            <button
              type="button"
              onClick={() =>
                append({
                  title: "",
                  description: "",
                  phone: "",
                  email: "",
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 text-primary hover:bg-primary/15 text-xs font-semibold transition-colors"
            >
              <Plus className="size-3.5" />
              Add Department
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {fields.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
              No direct departments configured. Click &ldquo;Add Department&rdquo; or &ldquo;Restore Defaults&rdquo;.
            </div>
          ) : (
            fields.map((field, index) => (
              <div
                key={field.id}
                className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary">
                    Department #{index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="size-3.5" />
                    Remove
                  </button>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-muted-foreground">Department Name</label>
                    <Input
                      {...form.register(`directDepartments.${index}.title` as const)}
                      placeholder="e.g., Front Desk & Support"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-muted-foreground">Direct Phone</label>
                    <Input
                      {...form.register(`directDepartments.${index}.phone` as const)}
                      placeholder="+880 1700-000001"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-muted-foreground">Direct Email</label>
                    <Input
                      type="email"
                      {...form.register(`directDepartments.${index}.email` as const)}
                      placeholder="frontdesk@velorahotels.com"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground">Description</label>
                  <Textarea
                    rows={2}
                    {...form.register(`directDepartments.${index}.description` as const)}
                    placeholder="Short description of what guests should contact this department for..."
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 3. Social Media Links */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5">
        <div className="border-b border-border pb-4">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Share2 className="size-5 text-primary" />
            Social Media & Footer Icon Links
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Controls the social icons in the website footer. Leave a platform URL empty to hide its icon cleanly.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Globe className="size-3.5 text-muted-foreground" />
              Instagram URL
            </label>
            <Input
              {...form.register("socialLinks.instagram")}
              placeholder="https://instagram.com/hotelvelora"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Globe className="size-3.5 text-muted-foreground" />
              Facebook URL
            </label>
            <Input
              {...form.register("socialLinks.facebook")}
              placeholder="https://facebook.com/hotelvelora"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Globe className="size-3.5 text-muted-foreground" />
              X (Twitter) URL
            </label>
            <Input
              {...form.register("socialLinks.twitter")}
              placeholder="https://x.com/hotelvelora"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Globe className="size-3.5 text-muted-foreground" />
              LinkedIn URL
            </label>
            <Input
              {...form.register("socialLinks.linkedin")}
              placeholder="https://linkedin.com/company/hotelvelora"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Globe className="size-3.5 text-muted-foreground" />
              YouTube URL (Optional)
            </label>
            <Input
              {...form.register("socialLinks.youtube")}
              placeholder="https://youtube.com/@hotelvelora"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 transition-all shadow-sm"
        >
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Save Contacts, Departments & Social Links
        </button>
      </div>
    </form>
  );
}
