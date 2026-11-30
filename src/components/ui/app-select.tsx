"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface AppSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

const EMPTY_VALUE_SENTINEL = "__VELORA_EMPTY__";

export interface AppSelectProps {
  options: ReadonlyArray<AppSelectOption>;
  value?: string | number | null;
  defaultValue?: string | number | null;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  id?: string;
  className?: string;
  contentClassName?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  size?: "sm" | "default" | "unset";
}

function toInternalValue(val: string | number | null | undefined): string | null {
  if (val === undefined || val === null) return null;
  const s = String(val);
  return s === "" ? EMPTY_VALUE_SENTINEL : s;
}

export function AppSelect({
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder = "Select an option",
  disabled,
  required,
  name,
  id,
  className,
  contentClassName,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  size = "unset",
}: AppSelectProps) {
  const normalizedItems = React.useMemo(
    () =>
      options.map((opt) => ({
        value: opt.value === "" ? EMPTY_VALUE_SENTINEL : opt.value,
        label: opt.label,
        disabled: opt.disabled,
      })),
    [options]
  );

  const hasEmptyOption = React.useMemo(
    () => options.some((opt) => opt.value === ""),
    [options]
  );

  const resolvedValue = React.useMemo(() => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    const str = String(value);
    if (str === "") {
      return hasEmptyOption ? EMPTY_VALUE_SENTINEL : null;
    }
    return str;
  }, [value, hasEmptyOption]);

  const resolvedDefaultValue = React.useMemo(() => {
    if (defaultValue === undefined) return undefined;
    return toInternalValue(defaultValue);
  }, [defaultValue]);

  const handleChange = React.useCallback(
    (next: string | null) => {
      if (!onValueChange) return;
      if (next === null || next === EMPTY_VALUE_SENTINEL) {
        onValueChange("");
        return;
      }
      onValueChange(next);
    },
    [onValueChange]
  );

  return (
    <Select
      items={normalizedItems}
      value={resolvedValue}
      defaultValue={resolvedDefaultValue}
      onValueChange={handleChange}
      disabled={disabled}
      required={required}
      name={name}
      id={id}
    >
      <SelectTrigger
        size={size}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        className={cn(
          "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground shadow-none",
          className
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className={contentClassName}>
        {normalizedItems.map((item) => (
          <SelectItem
            key={item.value}
            value={item.value}
            disabled={item.disabled}
          >
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
