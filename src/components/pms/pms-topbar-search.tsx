"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { BedDouble, CalendarCheck, Loader2, Search, Users, X } from "lucide-react";
import { useDebouncedCallback } from "use-debounce";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/providers/AuthContext";
import { isAdminRole, matchesDepartmentScopes } from "@/lib/role-utils";
import { ROLES } from "@/lib/roles";

interface GuestSearchResult {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  bookingsCount: number;
  latestBookingId?: string | null;
}

interface RoomSearchResult {
  id: string;
  roomNumber: number;
  name: string;
  category: string;
  floor: number;
  status: string;
  price: number;
}

interface ReservationSearchResult {
  id: string;
  confirmationNumber: string;
  guestName: string;
  guestEmail: string;
  roomNumber: number;
  roomName: string;
  checkInDate: string;
  checkOutDate: string;
  status: string;
}

interface GlobalSearchResponse {
  guests: GuestSearchResult[];
  rooms: RoomSearchResult[];
  reservations: ReservationSearchResult[];
}

interface FlattenedItem {
  key: string;
  href: string;
}

function subscribeNoop() {
  return () => {};
}

export function PMSTopbarSearch() {
  const router = useRouter();
  const { user } = useAuth();
  const roles = useMemo(() => user?.roles ?? [], [user?.roles]);
  const canViewReservations =
    isAdminRole(roles) ||
    roles.includes(ROLES.FRONT_DESK_MANAGER) ||
    (roles.includes(ROLES.STAFF) && matchesDepartmentScopes(roles, user?.department, ["FrontDesk"], user?.departmentScope));
  const canViewRooms =
    isAdminRole(roles) ||
    roles.includes(ROLES.FRONT_DESK_MANAGER) ||
    roles.includes(ROLES.HOTEL_SERVICE_MANAGER) ||
    (roles.includes(ROLES.STAFF) &&
      matchesDepartmentScopes(roles, user?.department, ["FrontDesk", "Housekeeping", "Maintenance", "HotelService"], user?.departmentScope));
  const canUseSearch = canViewReservations || canViewRooms;

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const requestSeqRef = useRef(0);

  const isMac = useSyncExternalStore(
    subscribeNoop,
    () => typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent),
    () => false
  );

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<GlobalSearchResponse | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  const runSearch = useCallback(async (searchText: string) => {
    if (!canUseSearch) return;
    const trimmed = searchText.trim();
    if (!trimmed) {
      requestSeqRef.current += 1;
      setResults(null);
      setLoading(false);
      setActiveIndex(-1);
      return;
    }

    const seq = ++requestSeqRef.current;
    setLoading(true);
    try {
      const res = await apiFetch(
        `/api/dashboard/search?q=${encodeURIComponent(trimmed)}`,
        { cache: "no-store" }
      );
      if (seq !== requestSeqRef.current) return;

      if (!res.ok) {
        setResults({ guests: [], rooms: [], reservations: [] });
        return;
      }

      const data: GlobalSearchResponse = await res.json();
      if (seq !== requestSeqRef.current) return;

      setResults({
        guests: canViewReservations ? (data.guests || []).slice(0, 3) : [],
        rooms: canViewRooms ? (data.rooms || []).slice(0, 3) : [],
        reservations: canViewReservations ? (data.reservations || []).slice(0, 3) : [],
      });
      setActiveIndex(-1);
    } catch {
      if (seq === requestSeqRef.current) {
        setResults({ guests: [], rooms: [], reservations: [] });
      }
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [canUseSearch, canViewReservations, canViewRooms]);

  const debouncedSearch = useDebouncedCallback((value: string) => {
    void runSearch(value);
  }, 300);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const flatItems = useMemo<FlattenedItem[]>(() => {
    if (!results) return [];
    const items: FlattenedItem[] = [];
    for (const g of results.guests) {
      items.push({
        key: `guest-${g.id}`,
        href: `/pms/reservations?search=${encodeURIComponent(g.email || g.fullName)}`,
      });
    }
    for (const r of results.rooms) {
      const targetHref = isAdminRole(roles)
        ? `/pms/rooms?SearchTerm=${encodeURIComponent(String(r.roomNumber))}`
        : canViewReservations
          ? `/pms/reservations/rooms?SearchTerm=${encodeURIComponent(String(r.roomNumber))}`
          : `/pms/housekeeping`;
      items.push({
        key: `room-${r.id}`,
        href: targetHref,
      });
    }
    for (const b of results.reservations) {
      items.push({
        key: `reservation-${b.id}`,
        href: `/pms/reservations?bookingId=${encodeURIComponent(b.id)}`,
      });
    }
    return items;
  }, [results, roles, canViewReservations]);

  const navigateTo = (href: string) => {
    setOpen(false);
    inputRef.current?.blur();
    router.push(href);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (flatItems.length > 0) {
        setOpen(true);
        setActiveIndex((prev) => (prev + 1) % flatItems.length);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (flatItems.length > 0) {
        setOpen(true);
        setActiveIndex((prev) => (prev <= 0 ? flatItems.length - 1 : prev - 1));
      }
    } else if (event.key === "Enter" && open && activeIndex >= 0 && flatItems[activeIndex]) {
      event.preventDefault();
      navigateTo(flatItems[activeIndex].href);
    }
  };

  const hasQuery = query.trim().length > 0;
  const guestsCount = results?.guests.length ?? 0;
  const roomsCount = results?.rooms.length ?? 0;
  const reservationsCount = results?.reservations.length ?? 0;
  const totalCount = guestsCount + roomsCount + reservationsCount;

  if (!canUseSearch) {
    return <div className="flex-1 max-w-md mx-2 sm:mx-6" />;
  }

  return (
    <div ref={containerRef} className="relative flex flex-1 max-w-md mx-2 sm:mx-6">
      <div className="relative w-full">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            setOpen(true);
            if (!val.trim()) {
              debouncedSearch.cancel();
              requestSeqRef.current += 1;
              setResults(null);
              setLoading(false);
              setActiveIndex(-1);
            } else {
              setLoading(true);
              debouncedSearch(val);
            }
          }}
          onKeyDown={handleInputKeyDown}
          placeholder={`Search guests, rooms, reservations... (${isMac ? "Cmd+K" : "Ctrl+K"})`}
          aria-label="Global PMS search"
          aria-expanded={open}
          role="combobox"
          aria-controls="pms-global-search-results"
          className="w-full h-9 rounded-xl border border-border/60 bg-accent/30 pl-9 pr-16 text-xs md:text-xs text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring transition-colors"
        />

        {hasQuery ? (
          <button
            type="button"
            onClick={() => {
              debouncedSearch.cancel();
              requestSeqRef.current += 1;
              setQuery("");
              setResults(null);
              setLoading(false);
              setActiveIndex(-1);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            {loading ? <Loader2 className="size-3.5 animate-spin" /> : <X className="size-3.5" />}
          </button>
        ) : (
          <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-border/80 bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground shadow-xs">
            {isMac ? "⌘K" : "Ctrl+K"}
          </kbd>
        )}
      </div>

      {open && hasQuery && (
        <div
          id="pms-global-search-results"
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 rounded-2xl border border-border bg-popover/98 backdrop-blur-md shadow-xl overflow-hidden max-h-[75vh] overflow-y-auto"
        >
          {loading && !results ? (
            <div className="flex items-center justify-center gap-2 px-4 py-6 text-xs text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" />
              Searching guests, rooms & reservations...
            </div>
          ) : totalCount === 0 && !loading ? (
            <div className="px-4 py-6 text-center text-xs text-muted-foreground">
              No matching guests, rooms, or reservations found for &quot;{query.trim()}&quot;.
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {results && results.guests.length > 0 && (
                <div className="p-2">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    <Users className="size-3 text-primary" />
                    Guests ({results.guests.length})
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {results.guests.map((guest, i) => {
                      const idx = i;
                      const href = `/pms/reservations?search=${encodeURIComponent(guest.email || guest.fullName)}`;
                      return (
                        <button
                          key={guest.id}
                          type="button"
                          role="option"
                          aria-selected={activeIndex === idx}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => navigateTo(href)}
                          className={cn(
                            "w-full flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer",
                            activeIndex === idx ? "bg-accent text-accent-foreground" : "hover:bg-accent/60"
                          )}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{guest.fullName}</p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {guest.email}
                              {guest.phoneNumber ? ` · ${guest.phoneNumber}` : ""}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                            {guest.bookingsCount} {guest.bookingsCount === 1 ? "stay" : "stays"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {results && results.rooms.length > 0 && (
                <div className="p-2">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    <BedDouble className="size-3 text-emerald-500" />
                    Rooms ({results.rooms.length})
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {results.rooms.map((room, i) => {
                      const idx = guestsCount + i;
                      const href = isAdminRole(roles)
                        ? `/pms/rooms?SearchTerm=${encodeURIComponent(String(room.roomNumber))}`
                        : canViewReservations
                          ? `/pms/reservations/rooms?SearchTerm=${encodeURIComponent(String(room.roomNumber))}`
                          : `/pms/housekeeping`;
                      return (
                        <button
                          key={room.id}
                          type="button"
                          role="option"
                          aria-selected={activeIndex === idx}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => navigateTo(href)}
                          className={cn(
                            "w-full flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer",
                            activeIndex === idx ? "bg-accent text-accent-foreground" : "hover:bg-accent/60"
                          )}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">
                              Room #{room.roomNumber} · {room.name}
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {room.category} · Floor {room.floor}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-foreground">
                            {room.status}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {results && results.reservations.length > 0 && (
                <div className="p-2">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    <CalendarCheck className="size-3 text-amber-500" />
                    Reservations ({results.reservations.length})
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {results.reservations.map((resItem, i) => {
                      const idx = guestsCount + roomsCount + i;
                      const href = `/pms/reservations?bookingId=${encodeURIComponent(resItem.id)}`;
                      return (
                        <button
                          key={resItem.id}
                          type="button"
                          role="option"
                          aria-selected={activeIndex === idx}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => navigateTo(href)}
                          className={cn(
                            "w-full flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer",
                            activeIndex === idx ? "bg-accent text-accent-foreground" : "hover:bg-accent/60"
                          )}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">
                              #{resItem.confirmationNumber} · {resItem.guestName}
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              Room #{resItem.roomNumber} ({resItem.roomName})
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-foreground">
                            {resItem.status}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
