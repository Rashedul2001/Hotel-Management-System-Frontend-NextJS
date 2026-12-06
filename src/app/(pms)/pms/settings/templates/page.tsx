"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useReactToPrint } from "react-to-print";
import {
  ArrowLeft,
  BarChart3,
  Braces,
  ClipboardCheck,
  Code2,
  FileCheck2,
  FileSpreadsheet,
  Printer,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import { RoleGuard } from "@/providers/role-guard";
import { ROLES } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BookingConfirmationSheet,
  CashierReceiptTemplate,
  FinancialStatementHeaderTemplate,
  GuestFolioInvoiceTemplate,
  RegistrationFolioCardTemplate,
} from "@/templates";

type PrintTemplateKey =
  | "confirmation"
  | "folio"
  | "receipt"
  | "registration"
  | "statement";

interface TemplateDescriptor {
  key: PrintTemplateKey;
  label: string;
  shortLabel: string;
  filePath: string;
  usedIn: string;
  description: string;
  icon: typeof FileCheck2;
  fields: Array<{ token: string; source: string }>;
}

const PRINT_TEMPLATES: TemplateDescriptor[] = [
  {
    key: "confirmation",
    label: "Booking Confirmation",
    shortLabel: "Confirmation",
    filePath: "src/templates/print/booking-confirmation-template.tsx",
    usedIn: "Guest Portal -> My Bookings -> Print Confirmation",
    description:
      "Reservation summary sheet sent/printed for guests with stay schedule, NID, breakdown, and cancellation policy.",
    icon: FileCheck2,
    fields: [
      { token: "{{hotelInfo.*}}", source: "System Settings -> Hotel Info" },
      { token: "{{booking.confirmationNumber}}", source: "Booking record reference code" },
      { token: "{{booking.status}}", source: "Reservation status badge" },
      { token: "{{booking.roomName}} / {{booking.roomCategory}}", source: "Booked room entity" },
      { token: "{{booking.checkIn}} / {{booking.checkOut}}", source: "Check-in & check-out dates + DB times" },
      { token: "{{booking.guestName}} / {{booking.guestNidNumber}}", source: "Guest details & KYC field" },
      { token: "{{booking.total}} / {{booking.paymentStatus}}", source: "Stay total & settlement info" },
    ],
  },
  {
    key: "folio",
    label: "Tax Invoice & Guest Folio",
    shortLabel: "Folio Invoice",
    filePath: "src/templates/print/guest-folio-invoice-template.tsx",
    usedIn: "PMS Billing -> Guest Folios & Invoices -> Print Invoice",
    description:
      "Itemized guest folio statement covering room charges, in-room dining postings, incidentals, payments, refunds, and balance due.",
    icon: FileSpreadsheet,
    fields: [
      { token: "{{hotelInfo.*}}", source: "Property header & concierge email" },
      { token: "{{detail.confirmationNumber}}", source: "Folio / booking reference" },
      { token: "{{detail.guestName}} / {{detail.roomNumber}}", source: "Guest profile & assigned unit" },
      { token: "{{charges[i].description}} / {{charges[i].amount}}", source: "Dynamic line-item charge rows" },
      { token: "{{summary.totalCharges}} / {{summary.totalPaid}}", source: "Folio billing totals" },
      { token: "{{summary.totalRefunded}} / {{summary.balanceDue}}", source: "Refund adjustments & balance due" },
    ],
  },
  {
    key: "receipt",
    label: "Cashier Payment Receipt",
    shortLabel: "Cashier Receipt",
    filePath: "src/templates/print/cashier-receipt-template.tsx",
    usedIn: "PMS Front Desk -> Cashier Desk -> Print Receipt",
    description:
      "Compact point-of-sale payment/refund slip issued by front-desk cashiers upon transaction settlement.",
    icon: Receipt,
    fields: [
      { token: "{{hotelInfo.hotelName}} / {{hotelInfo.frontDeskPhone}}", source: "System Settings -> Contacts" },
      { token: "{{transaction.transactionId}}", source: "Gateway or cashier transaction ID" },
      { token: "{{transaction.confirmationNumber}}", source: "Linked reservation confirmation" },
      { token: "{{transaction.guestName}} / {{transaction.roomNumber}}", source: "Payer name & room details" },
      { token: "{{transaction.paymentMethod}} / {{transaction.paidAt}}", source: "Settlement channel & BDT timestamp" },
      { token: "{{transaction.amount}}", source: "Settled paid or refunded total" },
    ],
  },
  {
    key: "registration",
    label: "Guest Registration Card",
    shortLabel: "Registration Card",
    filePath: "src/templates/print/registration-folio-card-template.tsx",
    usedIn: "PMS Reservations -> Reservation Details Modal -> Print Icon",
    description:
      "Front-office check-in registration & folio verification card including guest/officer signature blocks.",
    icon: ClipboardCheck,
    fields: [
      { token: "{{hotelInfo.*}}", source: "Property letterhead, check-in/out & contacts" },
      { token: "{{reservation.confirmationNumber}} / {{reservation.status}}", source: "Reservation header metadata" },
      { token: "{{reservation.guest*}}", source: "Primary guest contact & NID/Passport" },
      { token: "{{reservation.roomNumber}} / {{reservation.arrivalTime}}", source: "Assigned unit & ETA" },
      { token: "{{reservation.totalPrice}} / {{reservation.balanceDue}}", source: "Reservation value, paid & due amounts" },
      { token: "{{reservation.specialRequests}}", source: "Guest notes (rendered when supplied)" },
    ],
  },
  {
    key: "statement",
    label: "Financial & Ops Statements",
    shortLabel: "Reports & Revenue",
    filePath: "src/templates/print/financial-statement-header-template.tsx",
    usedIn: "PMS Reports (`/pms/reports`) & Revenue (`/pms/revenue`) -> Print",
    description:
      "Executive print letterhead and KPI statement structure automatically revealed when printing financial or operational reports.",
    icon: BarChart3,
    fields: [
      { token: "{{hotelInfo.*}}", source: "Brand letterhead & hotel contacts" },
      { token: "{{statementCategory}} / {{statementLabel}}", source: "Report or revenue statement header" },
      { token: "{{printedDate}}", source: "Client print date stamp" },
      { token: "{{dateRange.from}} / {{dateRange.to}}", source: "Selected reporting window" },
      { token: "{{kpis.totalRevenue}} / {{kpis.netProfit}}", source: "Financial KPI aggregates" },
      { token: "{{ops.*}} / {{reportRows}}", source: "Departmental & ledger tables" },
    ],
  },
];

function SeeTemplatesContent() {
  const [activeKey, setActiveKey] = useState<PrintTemplateKey>("confirmation");
  const printPreviewRef = useRef<HTMLDivElement>(null);

  const activeTemplate =
    PRINT_TEMPLATES.find((t) => t.key === activeKey) ?? PRINT_TEMPLATES[0];

  const triggerPrintWireframe = useReactToPrint({
    contentRef: printPreviewRef,
    documentTitle: `Template-Wireframe-${activeTemplate.key}`,
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary mb-1">
            <ShieldCheck className="size-4" />
            Admin Only · System Configuration
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            See Templates
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Inspect every printable template layout with highlighted{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono text-foreground">
              {"{{placeholder}}"}
            </code>{" "}
            fill locations. Real print actions across the system populate actual booking, folio, and hotel data automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/pms/settings">
            <Button variant="outline" size="sm" className="rounded-xl gap-2">
              <ArrowLeft className="size-4" />
              Back to Settings
            </Button>
          </Link>
          <Button
            size="sm"
            onClick={() => triggerPrintWireframe()}
            className="rounded-xl gap-2 bg-primary text-primary-foreground font-semibold shadow-sm"
          >
            <Printer className="size-4" />
            Print Wireframe
          </Button>
        </div>
      </div>

      {/* Template Tabs */}
      <Tabs
        value={activeKey}
        onValueChange={(val) => setActiveKey(val as PrintTemplateKey)}
      >
        <TabsList className="h-auto bg-transparent p-0 flex flex-wrap gap-2 justify-start w-full">
          {PRINT_TEMPLATES.map((tpl) => {
            const Icon = tpl.icon;
            return (
              <TabsTrigger
                key={tpl.key}
                value={tpl.key}
                className="h-auto flex-none px-4 py-2 rounded-xl text-xs font-semibold gap-2 bg-muted text-muted-foreground hover:text-foreground data-active:bg-primary dark:data-active:bg-primary data-active:text-primary-foreground dark:data-active:text-primary-foreground data-active:shadow-xs"
              >
                <Icon className="size-4" />
                {tpl.label}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>

      {/* Main Preview + Placeholder Legend */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6 items-start">
        {/* Paper Preview Frame */}
        <div className="rounded-2xl border border-border bg-muted/40 p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/70 pb-3">
            <div>
              <h2 className="text-sm font-bold text-foreground">{activeTemplate.label}</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {activeTemplate.description}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-mono text-muted-foreground shrink-0">
              <Code2 className="size-3.5 text-primary" />
              {activeTemplate.filePath}
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border/80 bg-slate-200/60 dark:bg-neutral-900/70 p-4 sm:p-6">
            <div ref={printPreviewRef} className="shadow-xl rounded-lg overflow-hidden">
              {activeKey === "confirmation" && (
                <BookingConfirmationSheet showPlaceholders />
              )}
              {activeKey === "folio" && (
                <GuestFolioInvoiceTemplate showPlaceholders />
              )}
              {activeKey === "receipt" && (
                <CashierReceiptTemplate showPlaceholders />
              )}
              {activeKey === "registration" && (
                <RegistrationFolioCardTemplate showPlaceholders />
              )}
              {activeKey === "statement" && (
                <FinancialStatementHeaderTemplate
                  subtitle="Operational Analytics & Revenue"
                  statementLabel="Executive / Revenue Statement"
                  showPlaceholders
                />
              )}
            </div>
          </div>
        </div>

        {/* Metadata & Fill Locations Legend */}
        <aside className="rounded-2xl border border-border bg-card p-5 space-y-5 shadow-xs">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              System Trigger Point
            </p>
            <p className="mt-1 text-xs font-medium text-foreground leading-relaxed">
              {activeTemplate.usedIn}
            </p>
          </div>

          <div className="border-t border-border pt-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <Braces className="size-4 text-primary" />
              Filling Locations ({activeTemplate.fields.length})
            </div>

            <div className="space-y-2.5">
              {activeTemplate.fields.map((field) => (
                <div
                  key={field.token}
                  className="rounded-xl border border-border/70 bg-muted/30 px-3 py-2 space-y-1"
                >
                  <code className="block font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    {field.token}
                  </code>
                  <p className="text-[11px] text-muted-foreground">{field.source}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-border pt-4 rounded-xl bg-primary/5 p-3.5 text-[11px] text-muted-foreground leading-relaxed">
            <strong className="text-foreground block mb-1">
              Live Printing Unchanged
            </strong>
            Placeholders appear only on this inspection route. Actual print actions populate real database hotel contacts and live guest/booking records.
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function SeeTemplatesAdminPage() {
  return (
    <RoleGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}>
      <SeeTemplatesContent />
    </RoleGuard>
  );
}
