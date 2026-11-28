"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, Crown, RefreshCw } from "lucide-react";
import { getGuests, updateGuestLoyalty, type GuestDirectoryItem } from "@/lib/guests-api";
import { formatBDT } from "@/lib/dashboard-api";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function VipGuestsPage() {
  const [vipGuests, setVipGuests] = useState<GuestDirectoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadVip = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getGuests({ vipOnly: true });
      setVipGuests(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVip();
  }, [loadVip]);

  const handleDemote = async (id: string) => {
    try {
      await updateGuestLoyalty(id, "Silver");
      toast.success("Guest tier updated to Silver.");
      await loadVip();
    } catch {
      toast.error("Failed to update tier.");
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-500 mb-1">
            <Crown className="h-4 w-4" /> Priority Hospitality
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            VIP &amp; Loyalty Members
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Gold, Platinum, and VIP tier guests eligible for complimentary upgrades and priority check-in.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadVip} disabled={loading} className="rounded-xl gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Loading VIP directory...</div>
      ) : vipGuests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          No Gold/Platinum/VIP members yet. Promote guests directly from the Guest Directory.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vipGuests.map((g) => (
            <div key={g.id} className="rounded-2xl border border-amber-500/30 bg-card p-5 space-y-3 shadow-2xs">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-foreground flex items-center gap-1.5">
                    <Crown className="w-4 h-4 text-amber-500" /> {g.fullName}
                  </h3>
                  <p className="text-xs text-muted-foreground">{g.email}</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-600 flex items-center gap-1">
                  <Award className="w-3 h-3" /> {g.loyaltyTier}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 text-xs border-t border-border">
                <div>
                  <span className="text-muted-foreground block text-[10px]">Stays</span>
                  <span className="font-bold">{g.totalStays}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px]">Points</span>
                  <span className="font-bold">{g.loyaltyPoints}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px]">Total Spend</span>
                  <span className="font-bold text-emerald-600">{formatBDT(g.totalSpent)}</span>
                </div>
              </div>
              {g.preferredRoomType && (
                <p className="text-[11px] text-muted-foreground">Preference: {g.preferredRoomType}</p>
              )}
              <div className="flex justify-end">
                <Button size="sm" variant="ghost" onClick={() => handleDemote(g.id)} className="text-xs">
                  Set Silver
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
