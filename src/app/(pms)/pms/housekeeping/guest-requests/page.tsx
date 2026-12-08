"use client";

import { useCallback, useEffect, useState } from "react";
import { BellRing, CheckCircle2, RefreshCw, UserCheck } from "lucide-react";
import {
  assignHousekeepingAttendant,
  getHousekeepingGuestRequests,
  getHousekeepingStaff,
  updateHousekeepingStatus,
  type HousekeepingTask,
} from "@/lib/housekeeping-api";
import { Button } from "@/components/ui/button";
import { AppSelect } from "@/components/ui/app-select";
import { toast } from "sonner";

export default function HousekeepingGuestRequestsPage() {
  const [requests, setRequests] = useState<HousekeepingTask[]>([]);
  const [staff, setStaff] = useState<Array<{ id: string; userId?: string | null; fullName: string }>>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [reqList, staffList] = await Promise.all([
        getHousekeepingGuestRequests(),
        getHousekeepingStaff(),
      ]);
      setRequests(reqList);
      setStaff(staffList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAssign = async (taskId: string, selectedVal: string) => {
    const match = staff.find((s) => (s.userId || s.fullName) === selectedVal);
    try {
      await assignHousekeepingAttendant(taskId, match?.fullName || selectedVal, match?.userId || undefined);
      toast.success("Assigned housekeeping staff notified!");
      await loadData();
    } catch {
      toast.error("Failed to assign staff.");
    }
  };

  const handleStatus = async (taskId: string, status: "InProgress" | "Clean") => {
    try {
      await updateHousekeepingStatus(taskId, status);
      toast.success(`Request updated to ${status}`);
      await loadData();
    } catch {
      toast.error("Failed to update status.");
    }
  };

  const staffOptions = [
    { value: "", label: "Assign Staff..." },
    ...staff.map((s) => ({ value: s.userId || s.fullName, label: s.fullName })),
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <BellRing className="h-4 w-4" /> Guest Room Service &amp; Amenities
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Guest Housekeeping Requests
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            In-house guest cleaning, extra linen, and amenity requests routed from the guest portal. Assign staff or mark completed.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadData} disabled={loading} className="rounded-xl gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Loading guest requests...</div>
      ) : requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          No active or recent guest housekeeping requests found.
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <div key={r.id} className="rounded-2xl border border-border bg-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-foreground">Room #{r.roomNumber} ({r.roomCategory})</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    r.priority === "Urgent" ? "bg-rose-500/15 text-rose-600" : "bg-amber-500/15 text-amber-600"
                  }`}>
                    {r.priority}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-muted">{r.status}</span>
                </div>
                <p className="text-xs text-foreground/90">{r.notes}</p>
                <p className="text-[11px] text-muted-foreground">
                  Due by {r.dueTime} • Assigned to: <strong>{r.assignedAttendant}</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {staff.length > 0 && r.status !== "Clean" && (
                  <div className="flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-muted-foreground" />
                    <div className="w-40">
                      <AppSelect
                        value={r.assignedUserId || ""}
                        onValueChange={(v) => {
                          if (v) void handleAssign(r.id, v);
                        }}
                        options={staffOptions}
                        className="h-8 rounded-lg px-2 text-xs"
                      />
                    </div>
                  </div>
                )}

                {r.status === "Pending" && (
                  <Button size="sm" variant="outline" onClick={() => handleStatus(r.id, "InProgress")} className="rounded-xl text-xs">
                    Start
                  </Button>
                )}
                {r.status !== "Clean" && (
                  <Button size="sm" onClick={() => handleStatus(r.id, "Clean")} className="rounded-xl text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
