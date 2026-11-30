"use client";

import React, { useEffect, useState } from "react";
import { FaFilter, FaMagnifyingGlass } from "react-icons/fa6";
import { useDebouncedCallback } from "use-debounce";
import { Input } from "@/components/ui/input";
import { AppSelect } from "@/components/ui/app-select";
import { ROOM_CATEGORIES, ROOM_STATUSES } from "./room-constants";

interface RoomFiltersProps {
  searchTerm: string;
  status: string;
  category: string;
  onFilterChange: (updates: {
    SearchTerm?: string | null;
    Status?: string | null;
    Category?: string | null;
    pageNumber: number;
  }) => void;
}

const STATUS_OPTIONS = [
  { value: "All", label: "All statuses" },
  ...ROOM_STATUSES.map((item) => ({ value: item, label: item })),
];

const CATEGORY_OPTIONS = [
  { value: "All", label: "All room categories" },
  ...ROOM_CATEGORIES.map((item) => ({ value: item, label: item })),
];

export function RoomFilters({
  searchTerm,
  status,
  category,
  onFilterChange,
}: RoomFiltersProps) {
  const [searchInput, setSearchInput] = useState(searchTerm);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSearchInput(searchTerm);
  }, [searchTerm]);

  const debouncedSearch = useDebouncedCallback((val: string) => {
    onFilterChange({
      SearchTerm: val.trim() || null,
      pageNumber: 1,
    });
  }, 300);

  const handleSearchChange = (val: string) => {
    setSearchInput(val);
    debouncedSearch(val);
  };

  return (
    <div className="bg-card shadow-sm p-4 border border-border rounded-2xl">
      <div className="flex xl:flex-row flex-col xl:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <FaMagnifyingGlass className="top-1/2 left-3 absolute text-muted-foreground text-sm -translate-y-1/2 pointer-events-none" />
          <Input
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search room number, room name or description..."
            className="bg-background pr-4 pl-10 border border-input focus-visible:border-primary rounded-xl h-11 text-foreground placeholder:text-muted-foreground text-sm shadow-none"
          />
        </div>

        <div className="flex sm:flex-row flex-col gap-3">
          <div className="relative min-w-[180px]">
            <FaFilter className="top-1/2 left-3 z-10 absolute text-muted-foreground text-xs -translate-y-1/2 pointer-events-none" />
            <AppSelect
              value={status}
              onValueChange={(v) =>
                onFilterChange({
                  Status: v === "All" ? null : v,
                  pageNumber: 1,
                })
              }
              aria-label="Filter by status"
              options={STATUS_OPTIONS}
              className="pl-9 pr-3 min-w-[180px] h-11 rounded-xl text-sm"
            />
          </div>

          <div className="min-w-[170px]">
            <AppSelect
              value={category}
              onValueChange={(v) =>
                onFilterChange({
                  Category: v === "All" ? null : v,
                  pageNumber: 1,
                })
              }
              aria-label="Filter by category"
              options={CATEGORY_OPTIONS}
              className="px-4 min-w-[170px] h-11 rounded-xl text-sm"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
