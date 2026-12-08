"use client";

import * as React from "react";
import { format, isValid, parseISO } from "date-fns";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "cn";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { BdTimePicker } from "@/components/ui/bd-time-picker";

export interface DatePickerProps {
  date?: Date;
  onDateChange?: (date: Date | undefined) => void;
  placeholder?: string;
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean | ((date: Date) => boolean);
  className?: string;
  buttonClassName?: string;
  id?: string;
  captionLayout?: "label" | "dropdown";
  startMonth?: Date;
  endMonth?: Date;
}

export function DatePicker({
  date,
  onDateChange,
  placeholder = "Pick a date",
  minDate,
  maxDate,
  disabled,
  className,
  buttonClassName,
  id,
  captionLayout = "label",
  startMonth,
  endMonth,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);

  const isDisabledDay = React.useCallback(
    (day: Date) => {
      if (typeof disabled === "function") {
        if (disabled(day)) return true;
      }
      const startOfDay = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate()
      );
      if (minDate) {
        const startOfMin = new Date(
          minDate.getFullYear(),
          minDate.getMonth(),
          minDate.getDate()
        );
        if (startOfDay < startOfMin) return true;
      }
      if (maxDate) {
        const startOfMax = new Date(
          maxDate.getFullYear(),
          maxDate.getMonth(),
          maxDate.getDate()
        );
        if (startOfDay > startOfMax) return true;
      }
      return false;
    },
    [disabled, minDate, maxDate]
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        id={id}
        type="button"
        disabled={typeof disabled === "boolean" ? disabled : false}
        className={cn(
          "flex h-10 w-full items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-sm font-normal text-foreground shadow-xs transition-colors hover:bg-accent/5 hover:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50",
          !date && "text-muted-foreground",
          buttonClassName,
          className
        )}
      >
        <span className="truncate">
          {date && isValid(date) ? format(date, "dd/MM/yyyy") : placeholder}
        </span>
        <CalendarIcon className="size-4 shrink-0 opacity-60 ml-2" />
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2 bg-popover z-50" align="start">
        <Calendar
          mode="single"
          selected={date}
          defaultMonth={date ?? minDate}
          captionLayout={captionLayout}
          startMonth={startMonth}
          endMonth={endMonth}
          onSelect={(selectedDate) => {
            onDateChange?.(selectedDate);
            setOpen(false);
          }}
          disabled={isDisabledDay}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}

export function parseIsoDateString(value?: string | null): Date | undefined {
  if (!value) return undefined;
  const datePart = value.split("T")[0];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return undefined;
  const parsed = parseISO(datePart);
  return isValid(parsed) ? parsed : undefined;
}

export function toIsoDateString(date?: Date): string {
  if (!date || !isValid(date)) return "";
  return format(date, "yyyy-MM-dd");
}

export interface IsoDatePickerProps {
  value?: string | null;
  onChange?: (isoDate: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  className?: string;
  buttonClassName?: string;
  id?: string;
  captionLayout?: "label" | "dropdown";
  startMonth?: Date;
  endMonth?: Date;
}

export function IsoDatePicker({
  value,
  onChange,
  placeholder = "Select date",
  min,
  max,
  disabled,
  className,
  buttonClassName,
  id,
  captionLayout = "dropdown",
  startMonth = new Date(1950, 0),
  endMonth = new Date(2035, 11),
}: IsoDatePickerProps) {
  const selected = React.useMemo(() => parseIsoDateString(value), [value]);
  const minDate = React.useMemo(() => parseIsoDateString(min), [min]);
  const maxDate = React.useMemo(() => parseIsoDateString(max), [max]);

  return (
    <DatePicker
      id={id}
      date={selected}
      onDateChange={(d) => onChange?.(toIsoDateString(d))}
      placeholder={placeholder}
      minDate={minDate}
      maxDate={maxDate}
      disabled={disabled}
      className={className}
      buttonClassName={buttonClassName}
      captionLayout={captionLayout}
      startMonth={startMonth}
      endMonth={endMonth}
    />
  );
}

function isoDateTimeToBdAmPm(time24?: string): string {
  if (!time24 || !/^\d{2}:\d{2}/.test(time24)) return "2:00 PM";
  const [hStr, mStr] = time24.split(":");
  const h = Number(hStr);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${mStr} ${period}`;
}

function bdAmPmTo24Hour(bdTime: string): string {
  const match = bdTime.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return "14:00";
  let h = Number(match[1]);
  const m = match[2];
  const period = match[3].toUpperCase();
  if (period === "PM" && h < 12) h += 12;
  if (period === "AM" && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${m}`;
}

export interface IsoDateTimePickerProps {
  value?: string | null;
  onChange?: (isoDateTime: string) => void;
  disabled?: boolean;
  className?: string;
  id?: string;
}

export function IsoDateTimePicker({
  value,
  onChange,
  disabled,
  className,
  id,
}: IsoDateTimePickerProps) {
  const raw = value || "";
  const [datePart, timePart] = raw.includes("T") ? raw.split("T") : [raw, ""];
  const currentTimeBd = isoDateTimeToBdAmPm(timePart);

  const handleDateChange = (nextDate: string) => {
    if (!nextDate) {
      onChange?.("");
      return;
    }
    const resolvedTime = timePart && /^\d{2}:\d{2}/.test(timePart) ? timePart.slice(0, 5) : "14:00";
    onChange?.(`${nextDate}T${resolvedTime}`);
  };

  const handleTimeChange = (nextBd: string) => {
    const t24 = bdAmPmTo24Hour(nextBd);
    const resolvedDate =
      datePart && /^\d{4}-\d{2}-\d{2}$/.test(datePart)
        ? datePart
        : format(new Date(), "yyyy-MM-dd");
    onChange?.(`${resolvedDate}T${t24}`);
  };

  return (
    <div className={cn("flex flex-col gap-2 sm:flex-row sm:items-center", className)}>
      <IsoDatePicker
        id={id}
        value={datePart}
        onChange={handleDateChange}
        disabled={disabled}
        placeholder="Select due date"
        buttonClassName="h-10 rounded-xl border border-border bg-background px-3 text-xs font-medium"
      />
      <BdTimePicker
        value={currentTimeBd}
        onChange={handleTimeChange}
        disabled={disabled}
        className="shrink-0"
      />
    </div>
  );
}

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export interface IsoMonthPickerProps {
  value?: string | null;
  onChange?: (yyyyMm: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  buttonClassName?: string;
  id?: string;
}

export function IsoMonthPicker({
  value,
  onChange,
  placeholder = "Select month",
  disabled,
  className,
  buttonClassName,
  id,
}: IsoMonthPickerProps) {
  const [open, setOpen] = React.useState(false);
  const parsedMatch = value?.match(/^(\d{4})-(\d{2})$/);
  const selectedYear = parsedMatch ? Number(parsedMatch[1]) : null;
  const selectedMonth = parsedMatch ? Number(parsedMatch[2]) : null;
  const [viewYear, setViewYear] = React.useState<number>(
    () => selectedYear ?? new Date().getFullYear()
  );

  const displayLabel = React.useMemo(() => {
    if (selectedYear !== null && selectedMonth !== null && selectedMonth >= 1 && selectedMonth <= 12) {
      return `${MONTHS_SHORT[selectedMonth - 1]} ${selectedYear}`;
    }
    return placeholder;
  }, [selectedYear, selectedMonth, placeholder]);

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen && selectedYear !== null && Number.isFinite(selectedYear)) {
          setViewYear(selectedYear);
        }
        setOpen(nextOpen);
      }}
    >
      <PopoverTrigger
        id={id}
        type="button"
        disabled={disabled}
        className={cn(
          "flex h-9 w-full items-center justify-between rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium text-foreground shadow-xs transition-colors hover:bg-accent/5 hover:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50",
          selectedYear === null && "text-muted-foreground",
          buttonClassName,
          className
        )}
      >
        <span className="truncate">{displayLabel}</span>
        <CalendarIcon className="size-3.5 shrink-0 opacity-60 ml-2" />
      </PopoverTrigger>
      <PopoverContent className="w-60 p-3 bg-popover z-50" align="end">
        <div className="flex items-center justify-between mb-2">
          <button
            type="button"
            onClick={() => setViewYear((y) => y - 1)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-muted text-foreground"
            aria-label="Previous year"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-xs font-bold text-foreground">{viewYear}</span>
          <button
            type="button"
            onClick={() => setViewYear((y) => y + 1)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-muted text-foreground"
            aria-label="Next year"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {MONTHS_SHORT.map((label, idx) => {
            const monthNum = idx + 1;
            const isSelected = selectedYear === viewYear && selectedMonth === monthNum;
            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  onChange?.(`${viewYear}-${String(monthNum).padStart(2, "0")}`);
                  setOpen(false);
                }}
                className={cn(
                  "rounded-lg py-1.5 text-xs font-semibold transition-colors",
                  isSelected
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "hover:bg-muted text-foreground"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
