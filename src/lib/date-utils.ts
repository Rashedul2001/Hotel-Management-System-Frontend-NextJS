import { format, parse, isValid, startOfDay, isBefore, isSameDay } from "date-fns";

export function parseDateString(value: string | null | undefined): Date | undefined {
  if (!value || !value.trim()) return undefined;
  let str = value.trim();
  try {
    str = decodeURIComponent(str);
  } catch {
    // ignore decode error and use raw str
  }

  // If already in ISO or date format containing T
  if (str.includes("T")) {
    const d = new Date(str);
    if (isValid(d) && !isNaN(d.getTime())) return startOfDay(d);
  }

  // Try dd/MM/yyyy
  let d = parse(str, "dd/MM/yyyy", new Date());
  if (isValid(d)) return startOfDay(d);

  // Try d/M/yyyy
  d = parse(str, "d/M/yyyy", new Date());
  if (isValid(d)) return startOfDay(d);

  // Try dd-MM-yyyy
  d = parse(str, "dd-MM-yyyy", new Date());
  if (isValid(d)) return startOfDay(d);

  // Try d-M-yyyy
  d = parse(str, "d-M-yyyy", new Date());
  if (isValid(d)) return startOfDay(d);

  // Try yyyy-MM-dd
  d = parse(str, "yyyy-MM-dd", new Date());
  if (isValid(d)) return startOfDay(d);

  // Try yyyy/MM/dd
  d = parse(str, "yyyy/MM/dd", new Date());
  if (isValid(d)) return startOfDay(d);

  // Fallback to new Date(str)
  d = new Date(str);
  if (isValid(d) && !isNaN(d.getTime())) return startOfDay(d);

  return undefined;
}

export function formatDateToDDMMYYYY(date: Date | string | null | undefined): string {
  if (!date) return "";
  if (typeof date === "string") {
    const parsed = parseDateString(date);
    return parsed ? format(parsed, "dd/MM/yyyy") : "";
  }
  if (isValid(date)) {
    return format(date, "dd/MM/yyyy");
  }
  return "";
}

/** Formats a Date into local calendar YYYY-MM-DD without UTC timezone day-shift. */
export function formatLocalIsoDate(date: Date = new Date()): string {
  return isValid(date) ? format(date, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");
}

/** Formats a Date into local calendar YYYY-MM without UTC timezone month-shift. */
export function formatLocalIsoMonth(date: Date = new Date()): string {
  return isValid(date) ? format(date, "yyyy-MM") : format(new Date(), "yyyy-MM");
}

export function formatDisplayDate(
  date: Date | string | null | undefined,
  pattern: string = "MMM d, yyyy"
): string {
  if (!date) return "";
  const d = date instanceof Date ? date : parseDateString(date);
  if (!d || !isValid(d)) return typeof date === "string" ? date : "";
  return format(d, pattern);
}

export function calculateNights(
  checkIn: Date | string | null | undefined,
  checkOut: Date | string | null | undefined
): number {
  const start = checkIn instanceof Date ? checkIn : parseDateString(checkIn);
  const end = checkOut instanceof Date ? checkOut : parseDateString(checkOut);
  if (!start || !end) return 1;

  const diffMs = end.getTime() - start.getTime();
  const diffDays = Math.round(diffMs / 86400000);
  return Math.max(1, isNaN(diffDays) ? 1 : diffDays);
}

export function validateStayDates(
  checkIn: Date | string | null | undefined,
  checkOut: Date | string | null | undefined
): { isValid: boolean; error?: string } {
  // Check if string arguments were provided but unparseable
  if (typeof checkIn === "string" && checkIn.trim() && !parseDateString(checkIn)) {
    return {
      isValid: false,
      error: "Invalid check-in date format. Expected dd/mm/yyyy.",
    };
  }

  if (typeof checkOut === "string" && checkOut.trim() && !parseDateString(checkOut)) {
    return {
      isValid: false,
      error: "Invalid check-out date format. Expected dd/mm/yyyy.",
    };
  }

  const inDate = checkIn instanceof Date ? checkIn : parseDateString(checkIn);
  const outDate = checkOut instanceof Date ? checkOut : parseDateString(checkOut);
  const today = startOfDay(new Date());

  if (inDate) {
    if (isBefore(inDate, today)) {
      return {
        isValid: false,
        error: "Check-in date cannot be in the past.",
      };
    }
  }

  if (inDate && outDate) {
    if (isBefore(outDate, inDate) || isSameDay(outDate, inDate)) {
      return {
        isValid: false,
        error: "Check-out date must be after check-in date.",
      };
    }
  } else if (outDate) {
    if (isBefore(outDate, today) || isSameDay(outDate, today)) {
      return {
        isValid: false,
        error: "Check-out date must be in the future.",
      };
    }
  }

  return { isValid: true };
}

export const BD_TIME_ZONE = "Asia/Dhaka";

export function formatBdTime(
  dateInput: Date | string | null | undefined,
  fallback: string = "—"
): string {
  if (!dateInput) return fallback;
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return fallback;
  return d.toLocaleTimeString("en-US", {
    timeZone: BD_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatBdDateTime(
  dateInput: Date | string | null | undefined,
  fallback: string = "—"
): string {
  if (!dateInput) return fallback;
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return fallback;
  return d.toLocaleString("en-US", {
    timeZone: BD_TIME_ZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Converts 24-hour timestamps or time ranges (e.g., "14:00", "15:00 - 23:30")
 * into BD 12-hour AM/PM strings while preserving already-formatted AM/PM labels.
 */
export function normalizeToBdAmPm(
  raw: string | null | undefined,
  fallback: string = "2:00 PM"
): string {
  if (!raw || !raw.trim()) return fallback;
  return raw.trim().replace(
    /\b([01]?\d|2[0-3]):([0-5]\d)\b(?!\s*(?:AM|PM))/gi,
    (_, hourStr: string, minStr: string) => {
      const h24 = parseInt(hourStr, 10);
      if (isNaN(h24)) return `${hourStr}:${minStr}`;
      const period = h24 >= 12 ? "PM" : "AM";
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      return `${h12}:${minStr} ${period}`;
    }
  );
}

export function parseTimeParts(value: string | null | undefined): {
  hour12: number;
  minute: string;
  period: "AM" | "PM";
} {
  const normalized = normalizeToBdAmPm(value, "2:00 PM");
  const ampmMatch = normalized.match(/\b(1[0-2]|0?[1-9]):([0-5]\d)\s*(AM|PM)\b/i);
  if (ampmMatch) {
    return {
      hour12: parseInt(ampmMatch[1], 10),
      minute: ampmMatch[2].padStart(2, "0"),
      period: ampmMatch[3].toUpperCase() === "AM" ? "AM" : "PM",
    };
  }
  return { hour12: 2, minute: "00", period: "PM" };
}

export function formatTimeParts(
  hour12: number,
  minute: string,
  period: "AM" | "PM"
): string {
  const safeHour = Math.min(12, Math.max(1, Math.round(hour12) || 12));
  const safeMin = String(Math.min(59, Math.max(0, parseInt(minute, 10) || 0))).padStart(2, "0");
  return `${safeHour}:${safeMin} ${period}`;
}
