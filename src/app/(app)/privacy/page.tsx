import type { Metadata } from "next";
import { LivePrivacyContent } from "@/components/shared/live-legal-pages";

export const metadata: Metadata = {
  title: "Privacy Policy | Velora Hotels & Suites",
  description:
    "Learn how Velora Hotels & Suites collects, safeguards, and respects your personal data, payment details, and stay preferences.",
};

export default function PrivacyPolicyPage() {
  return <LivePrivacyContent />;
}
