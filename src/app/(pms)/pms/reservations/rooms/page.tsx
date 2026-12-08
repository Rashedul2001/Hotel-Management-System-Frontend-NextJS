"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BedDouble,
  Search,
  RefreshCw,
  Users,
  CheckCircle2,
  Eye,
  Building,
} from "lucide-react";
import { getRooms, type Room } from "@/lib/admin-rooms-api";
import { formatBDT } from "@/lib/dashboard-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

export default function ReservationsRoomsReadonlyPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [previewRoom, setPreviewRoom] = useState<Room | null>(null);

  const loadRooms = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getRooms({ pageSize: 150 });
      setRooms(res.rooms || []);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load rooms inventory");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRooms();
  }, [loadRooms]);

  const filtered = rooms.filter((r) => {
    if (statusFilter !== "all" && r.status.toLowerCase() !== statusFilter.toLowerCase()) {
      return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        r.name.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.roomNumber.toString().includes(q) ||
        r.bedType.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <BedDouble className="h-4 w-4" /> Front Desk Room Directory (Read-Only)
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Rooms Inventory Overview
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            View real-time room statuses, rates, floor placement, bed configurations, and guest amenities before booking.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadRooms} disabled={loading} className="rounded-xl gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-card border border-border rounded-2xl p-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search room #, category, bed type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 rounded-xl text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {["all", "Available", "Occupied", "Cleaning", "Maintenance", "Blocked"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                statusFilter === st
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {st === "all" ? "All Rooms" : st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-muted-foreground">Loading room inventory...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((room) => (
            <div
              key={room.id}
              className="rounded-2xl border border-border bg-card overflow-hidden shadow-2xs flex flex-col justify-between"
            >
              <div className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                      Room #{room.roomNumber} • Floor {room.floor}
                    </span>
                    <h3 className="text-base font-bold text-foreground mt-0.5">{room.name}</h3>
                    <p className="text-xs text-muted-foreground">{room.category}</p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      room.status === "Available"
                        ? "bg-emerald-500/15 text-emerald-600"
                        : room.status === "Occupied"
                          ? "bg-blue-500/15 text-blue-600"
                          : room.status === "Cleaning"
                            ? "bg-amber-500/15 text-amber-600"
                            : "bg-rose-500/15 text-rose-600"
                    }`}
                  >
                    {room.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1">
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-primary" /> Max {room.capacity} Guests
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-primary" /> {room.bedType}
                  </div>
                </div>

                <p className="text-xs text-muted-foreground line-clamp-2">{room.description}</p>
              </div>

              <div className="px-5 py-3 bg-muted/30 border-t border-border flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-muted-foreground block">Nightly Rate</span>
                  <span className="text-sm font-black text-foreground">{formatBDT(room.price)}</span>
                </div>
                <Button size="sm" variant="outline" onClick={() => setPreviewRoom(room)} className="rounded-xl text-xs gap-1.5">
                  <Eye className="w-3.5 h-3.5" /> View Info
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={Boolean(previewRoom)} onOpenChange={(o) => !o && setPreviewRoom(null)}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              Room #{previewRoom?.roomNumber} — {previewRoom?.name}
            </DialogTitle>
          </DialogHeader>
          {previewRoom && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-muted/40 border border-border">
                <div>
                  <span className="text-muted-foreground block">Category</span>
                  <span className="font-semibold text-foreground">{previewRoom.category}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Rate / Night</span>
                  <span className="font-bold text-primary">{formatBDT(previewRoom.price)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Floor / Size</span>
                  <span className="font-semibold text-foreground">
                    Floor {previewRoom.floor} • {previewRoom.size || 0} sq ft
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Capacity & Bed</span>
                  <span className="font-semibold text-foreground">
                    {previewRoom.capacity} Guests • {previewRoom.bedType}
                  </span>
                </div>
              </div>
              <div>
                <span className="font-semibold text-foreground block mb-1">Description</span>
                <p className="text-muted-foreground leading-relaxed">{previewRoom.description}</p>
              </div>
              {previewRoom.amenities && previewRoom.amenities.length > 0 && (
                <div>
                  <span className="font-semibold text-foreground block mb-1.5">Included Amenities</span>
                  <div className="flex flex-wrap gap-1.5">
                    {previewRoom.amenities.map((a) => (
                      <span
                        key={a.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium text-[11px]"
                      >
                        <CheckCircle2 className="w-3 h-3" /> {a.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
