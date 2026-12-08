"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Building,
  CheckCircle2,
  CreditCard,
  FileText,
  Lock,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { PrivacyOfficerContact } from "@/components/shared/privacy-officer-contact";
import { getPublicKnowledgeEntries, type KnowledgeEntry } from "@/lib/knowledge-api";

export function LiveTermsContent() {
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    getPublicKnowledgeEntries("Terms")
      .then((data) => {
        if (active) setEntries(data);
      })
      .catch(() => {
        // Retain graceful fallback if API is unreachable during build/offline
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const cancellationTiers = entries.filter((e) =>
    e.category.toLowerCase().includes("cancellation")
  );
  const generalTerms = entries.filter(
    (e) => !e.category.toLowerCase().includes("cancellation")
  );
  const latestUpdate = entries.reduce<string | null>((acc, item) => {
    if (!acc || new Date(item.updatedAt) > new Date(acc)) return item.updatedAt;
    return acc;
  }, null);

  return (
    <div className="min-h-screen bg-background text-foreground py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Header */}
        <div className="border-b border-border pb-8 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary mb-3">
            <FileText className="size-3.5" />
            Legal & Guest Stay Agreement
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Terms of Service & Guest Policy
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Effective Date: January 1, 2026
            {latestUpdate
              ? ` · Live Policy Synced: ${new Date(latestUpdate).toLocaleDateString()}`
              : " · Standard Property Policy"}
          </p>
        </div>

        {/* Highlighted Cancellation & Refund Policy Box */}
        <section
          id="cancellation"
          className="rounded-3xl border-2 border-primary/30 bg-primary/5 p-6 sm:p-8 shadow-sm relative overflow-hidden"
        >
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-primary text-primary-foreground shrink-0 shadow-md">
              <RotateCcw className="size-6" />
            </div>
            <div className="space-y-3 flex-1">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Important Policy Notice
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                Official Booking Cancellation & Refund Policy
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Hotel Velora enforces a transparent, automated cancellation schedule for all reservations:
              </p>

              {cancellationTiers.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                  {cancellationTiers.map((tier, idx) => {
                    const style =
                      idx === 0
                        ? {
                            box: "border-emerald-500/30 bg-emerald-500/10",
                            title: "text-emerald-600 dark:text-emerald-400",
                            Icon: CheckCircle2,
                          }
                        : idx === 1
                          ? {
                              box: "border-amber-500/30 bg-amber-500/10",
                              title: "text-amber-600 dark:text-amber-400",
                              Icon: AlertTriangle,
                            }
                          : {
                              box: "border-rose-500/30 bg-rose-500/10",
                              title: "text-rose-600 dark:text-rose-400",
                              Icon: RotateCcw,
                            };
                    const TierIcon = style.Icon;
                    return (
                      <div
                        key={tier.id}
                        className={`rounded-2xl border p-5 space-y-2 ${style.box}`}
                      >
                        <div className={`flex items-center gap-2 font-bold text-base ${style.title}`}>
                          <TierIcon className="size-5 shrink-0" />
                          <span>{tier.summary || tier.title}</span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {tier.content}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 space-y-2">
                    <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-base">
                      <CheckCircle2 className="size-5 shrink-0" />
                      <span>100% Full Refund</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Cancel <strong>7 or more days (168+ hours)</strong> prior to check-in for a full 100% refund.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-2">
                    <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-base">
                      <AlertTriangle className="size-5 shrink-0" />
                      <span>50% Partial Refund</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Cancel <strong>between 3 and 6 days (72–167 hours)</strong> prior to check-in for a 50% refund.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 space-y-2">
                    <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold text-base">
                      <RotateCcw className="size-5 shrink-0" />
                      <span>No Refund (0%)</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Cancel <strong>less than 3 days (&lt; 72 hours)</strong> before check-in or no-show: non-refundable.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Dynamic Live Terms Sections */}
        {generalTerms.length > 0 ? (
          <div className="space-y-8">
            {generalTerms.map((section) => (
              <section key={section.id} className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                  <span>{section.category}</span>
                </div>
                <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
                  <Building className="size-5 text-primary shrink-0" />
                  {section.title}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {section.content}
                </p>
              </section>
            ))}
          </div>
        ) : loaded ? (
          <div className="space-y-6">
            <section className="space-y-3">
              <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
                <Building className="size-5 text-primary" />
                1. Agreement & Booking Confirmation
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                By booking a suite or using services offered by Hotel Velora, you agree to comply with our guest stay regulations. Reservations hold a 15-minute payment window and are confirmed upon SSLCommerz payment authorization or Front Desk approval.
              </p>
            </section>
            <section className="space-y-3">
              <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
                <CreditCard className="size-5 text-primary" />
                2. Payments & Folio Settlement
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                All rates are quoted in Bangladeshi Taka (BDT) and settled via SSLCommerz or the Front Desk cashier prior to check-out.
              </p>
            </section>
          </div>
        ) : null}

        {/* Contact & Questions */}
        <section className="border-t border-border pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-foreground text-sm">Have questions regarding our terms?</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Our front office concierge is available 24/7 to assist with policy inquiries.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/contact"
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs hover:opacity-90 transition"
            >
              Contact Concierge
            </Link>
            <Link
              href="/privacy"
              className="px-4 py-2 rounded-xl border border-border bg-card text-foreground text-xs font-semibold hover:bg-muted transition"
            >
              Privacy Policy
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export function LivePrivacyContent() {
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);

  useEffect(() => {
    let active = true;
    getPublicKnowledgeEntries("Privacy")
      .then((data) => {
        if (active) setEntries(data);
      })
      .catch(() => {
        // Retain graceful fallback
      });
    return () => {
      active = false;
    };
  }, []);

  const commitment = entries.find((e) =>
    e.category.toLowerCase().includes("commitment")
  );
  const sections = entries.filter((e) => e.id !== commitment?.id);
  const latestUpdate = entries.reduce<string | null>((acc, item) => {
    if (!acc || new Date(item.updatedAt) > new Date(acc)) return item.updatedAt;
    return acc;
  }, null);

  return (
    <div className="min-h-screen bg-background text-foreground py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Header */}
        <div className="border-b border-border pb-8 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary mb-3">
            <ShieldCheck className="size-3.5" />
            Guest Data Protection
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Effective Date: January 1, 2026
            {latestUpdate
              ? ` · Live Policy Synced: ${new Date(latestUpdate).toLocaleDateString()}`
              : " · Guest Privacy Standard"}
          </p>
        </div>

        {/* Commitment Banner */}
        <div className="rounded-3xl border border-primary/20 bg-primary/5 p-6 sm:p-8 flex items-start gap-4">
          <div className="p-3 rounded-2xl bg-primary text-primary-foreground shrink-0 shadow-md">
            <Lock className="size-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg sm:text-xl font-bold text-foreground">
              {commitment?.title || "Our Privacy Commitment to Our Guests"}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {commitment?.content ||
                "At Velora Hotels & Suites (\"Hotel Velora\"), we treat your personal privacy with meticulous care and discretion. We never sell, lease, or monetize your personal data."}
            </p>
          </div>
        </div>

        {/* Dynamic Live Privacy Sections */}
        {sections.length > 0 ? (
          <div className="space-y-8">
            {sections.map((section) => (
              <section key={section.id} className="space-y-2.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  {section.category}
                </span>
                <h2 className="text-xl font-bold text-foreground">{section.title}</h2>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {section.content}
                </p>
              </section>
            ))}
          </div>
        ) : (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-foreground">Data Protection & Security</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              We collect only essential reservation, profile, and dining data needed to deliver your hospitality experience. Online payments are tokenized via PCI-DSS Level 1 compliant SSLCommerz—raw card numbers and CVV codes are never stored on our servers.
            </p>
          </section>
        )}

        {/* Contact */}
        <section className="border-t border-border pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-foreground text-sm">Questions or Data Inquiries?</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              <PrivacyOfficerContact />
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/terms"
              className="px-4 py-2 rounded-xl border border-border bg-card text-foreground text-xs font-semibold hover:bg-muted transition flex items-center gap-1.5"
            >
              <FileText className="size-3.5" />
              Terms of Service
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
