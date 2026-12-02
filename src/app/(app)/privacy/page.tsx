import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  Eye,
  Server,
  UserCheck,
  CreditCard,
  FileText,
} from "lucide-react";
import { PrivacyOfficerContact } from "@/components/shared/privacy-officer-contact";

export const metadata: Metadata = {
  title: "Privacy Policy | Velora Hotels & Suites",
  description:
    "Learn how Velora Hotels & Suites collects, safeguards, and respects your personal data, payment details, and stay preferences.",
};

export default function PrivacyPolicyPage() {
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
            Effective Date: January 1, 2026 · Last Updated: November 24, 2026
          </p>
        </div>

        {/* Commitment Banner */}
        <div className="rounded-3xl border border-primary/20 bg-primary/5 p-6 sm:p-8 flex items-start gap-4">
          <div className="p-3 rounded-2xl bg-primary text-primary-foreground shrink-0 shadow-md">
            <Lock className="size-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg sm:text-xl font-bold text-foreground">
              Our Privacy Commitment to Our Guests
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              At Velora Hotels & Suites (&quot;Hotel Velora&quot;), we treat your personal privacy with the same meticulous care and discretion that we extend to your stay. We never sell, lease, or monetize your personal data.
            </p>
          </div>
        </div>

        {/* Section 1: Information Collected */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
            <Eye className="size-5 text-primary" />
            1. Information We Collect
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            We collect information you provide directly to us when interacting with our digital platforms or during your physical stay at Hotel Velora:
          </p>
          <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground pl-2 leading-relaxed">
            <li>
              <strong>Profile & Identification Data:</strong> Full name, email address, phone number, government-issued ID/passport numbers, date of birth, and home address.
            </li>
            <li>
              <strong>Reservation Details:</strong> Check-in and check-out dates, room selection, occupancy counts, special requests, and cancellation records.
            </li>
            <li>
              <strong>Guest Stay Preferences:</strong> Room type preferences (e.g. high floor, king bed, quiet zone), dietary restrictions, and favorite suites saved in your account.
            </li>
            <li>
              <strong>Dining & Service Orders:</strong> In-room dining orders, restaurant charges, delivery destinations, and folio billing records.
            </li>
            <li>
              <strong>Account Security Credentials:</strong> Encrypted password hashes, two-factor authentication (2FA) verification statuses, and connected social OAuth provider identifiers (Google, GitHub, Facebook, LinkedIn).
            </li>
          </ul>
        </section>

        {/* Section 2: How We Use Data */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
            <UserCheck className="size-5 text-primary" />
            2. How We Use Your Information
          </h2>
          <div className="space-y-2 text-sm text-muted-foreground leading-relaxed">
            <p>We process your personal information for lawful hospitality purposes, including:</p>
            <p>• Facilitating room reservations, room allocation, check-in, and departure logistics.</p>
            <p>• Preparing and delivering in-room dining orders accurately to your room.</p>
            <p>• Sending automated transactional communications, such as booking confirmation codes, two-factor security codes, and invoice receipts.</p>
            <p>• Processing cancellations and refunds per our tiered policy (100% refund $\ge$ 7 days before check-in; 50% refund 3–6 days; no refund &lt; 3 days).</p>
            <p>• Complying with municipal hospitality, anti-money laundering, and law enforcement reporting mandates.</p>
          </div>
        </section>

        {/* Section 3: Payment Security */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
            <CreditCard className="size-5 text-primary" />
            3. Payment Security & SSLCommerz Processing
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Your financial security is our highest priority. All card payments, mobile wallets (bKash, Nagad, Rocket), and online bank transactions are tokenized and processed through SSLCommerz—a certified PCI-DSS Level 1 compliant gateway provider.
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Hotel Velora servers <strong>never store or view full credit or debit card numbers, PINs, or CVV security codes</strong>. We store only anonymized transaction references (ValId, Transaction ID) necessary to verify payment completion and calculate refunds.
          </p>
        </section>

        {/* Section 4: Data Retention & Rights */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
            <Server className="size-5 text-primary" />
            4. Data Retention & Guest Rights
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            You retain full control over your personal data:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-sm text-muted-foreground pl-2 leading-relaxed">
            <li>
              <strong>Access & Update:</strong> You may edit your profile information, contact numbers, and preferences at any time via your Guest Profile page.
            </li>
            <li>
              <strong>Account Deletion:</strong> You may request permanent deletion of your account and historical profile by contacting our Data Protection Officer, subject to mandatory legal tax retention requirements.
            </li>
            <li>
              <strong>Security Controls:</strong> You may enable or disable two-factor authentication (2FA) and disconnect linked OAuth social accounts at will.
            </li>
          </ul>
        </section>

        {/* Section 5: Contact */}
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
