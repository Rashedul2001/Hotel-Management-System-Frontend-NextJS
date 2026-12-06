/**
 * Unified Frontend Document & Print Templates
 *
 * Edit individual printable layouts directly inside `src/templates/print/`:
 * - `template-slot.tsx`                     -> Placeholder token renderer for See Templates view
 * - `brand-header.tsx`                      -> Shared Navbar "V" logo letterhead
 * - `booking-confirmation-template.tsx`     -> Guest Booking Confirmation Sheet
 * - `guest-folio-invoice-template.tsx`      -> Tax Invoice & Guest Folio (PMS Billing)
 * - `cashier-receipt-template.tsx`          -> Official Cashier Receipt (PMS Front Desk)
 * - `registration-folio-card-template.tsx`  -> Guest Registration & Folio Card (PMS Reservations)
 * - `financial-statement-header-template.tsx` -> Executive Reports & Revenue Print Header
 */

export * from "./print/template-slot";
export * from "./print/brand-header";
export * from "./print/booking-confirmation-template";
export * from "./print/guest-folio-invoice-template";
export * from "./print/cashier-receipt-template";
export * from "./print/registration-folio-card-template";
export * from "./print/financial-statement-header-template";
