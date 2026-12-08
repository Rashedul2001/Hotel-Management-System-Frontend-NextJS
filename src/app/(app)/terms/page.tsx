import type { Metadata } from "next";
import { LiveTermsContent } from "@/components/shared/live-legal-pages";

export const metadata: Metadata = {
  title: "Terms of Service & Cancellation Policy | Velora Hotels & Suites",
  description:
    "Review the terms of service, cancellation policy, in-room dining billing, and guest stay rules for Velora Hotels & Suites.",
};

export default function TermsOfServicePage() {
  return <LiveTermsContent />;
}
