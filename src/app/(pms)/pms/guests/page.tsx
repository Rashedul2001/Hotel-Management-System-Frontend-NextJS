"use client";

import { useCallback, useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import {
  BedDouble,
  Crown,
  Eye,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Star,
  Users,
} from "lucide-react";
import {
  getGuestDetails,
  getGuests,
  adjustGuestLoyalty,
  updateGuestPreferences,
  type GuestDetailResponse,
  type GuestDirectoryItem,
} from "@/lib/guests-api";
import { VipTierBadge } from "@/components/pms/guests/vip-tier-badge";
import { useAuth } from "@/providers/AuthContext";
import { isAdminRole } from "@/lib/role-utils";
import { formatBDT } from "@/lib/dashboard-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AppSelect } from "@/components/ui/app-select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

type GuestMetaValues = {
  loyaltyTier: string;
  pointsDelta: string;
  vipNotes: string;
  reason: string;
  preferredRoomType: string;
  preferredBedType: string;
  about: string;
};

const LOYALTY_TIER_OPTIONS = [
  { value: "Guest", label: "Standard Guest" },
  { value: "Silver", label: "Silver Member" },
  { value: "Gold", label: "Gold Member" },
  { value: "Platinum", label: "Platinum Elite" },
  { value: "VIP", label: "VIP Recognition" },
];

export default function GuestsDirectoryPage() {
  const { user: currentUser } = useAuth();
  const isAdmin = isAdminRole(currentUser?.roles ?? []);
  const [guests, setGuests] = useState<GuestDirectoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("all");

  const [selectedDetail, setSelectedDetail] = useState<GuestDetailResponse | null>(null);
  const [saving, setSaving] = useState(false);

  const metaForm = useForm<GuestMetaValues>({
    defaultValues: {
      loyaltyTier: "Guest",
      pointsDelta: "",
      vipNotes: "",
      reason: "",
      preferredRoomType: "",
      preferredBedType: "",
      about: "",
    },
  });

  const loadGuests = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getGuests({
        search: search || undefined,
        tier: tierFilter !== "all" ? tierFilter : undefined,
      });
      setGuests(data);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to fetch guests");
    } finally {
      setLoading(false);
    }
  }, [search, tierFilter]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadGuests(), 0);
    return () => window.clearTimeout(t);
  }, [loadGuests]);

  const handleOpenProfile = async (userId: string) => {
    try {
      const detail = await getGuestDetails(userId);
      setSelectedDetail(detail);
      metaForm.reset({
        loyaltyTier: detail.profile?.loyaltyTier || "Guest",
        pointsDelta: "",
        vipNotes: detail.profile?.vipNotes || "",
        reason: "",
        preferredRoomType: detail.profile?.preferredRoomType || "",
        preferredBedType: detail.profile?.preferredBedType || "",
        about: detail.profile?.about || "",
      });
    } catch {
      toast.error("Unable to load guest stay profile.");
    }
  };

  const handleSaveGuestMeta = async (values: GuestMetaValues) => {
    if (!selectedDetail) return;
    const delta = values.pointsDelta.trim() ? Number(values.pointsDelta) : undefined;
    if (delta && delta !== 0 && !values.reason.trim()) {
      toast.error("Please enter a reason for adjusting loyalty points.");
      return;
    }
    const tierChanged = values.loyaltyTier !== (selectedDetail.profile?.loyaltyTier || "Guest");
    const notesChanged = values.vipNotes.trim() !== (selectedDetail.profile?.vipNotes || "").trim();
    const loyaltyChanged = tierChanged || notesChanged || Boolean(delta && delta !== 0);

    const prefsChanged =
      values.preferredRoomType.trim() !== (selectedDetail.profile?.preferredRoomType || "").trim() ||
      values.preferredBedType.trim() !== (selectedDetail.profile?.preferredBedType || "").trim() ||
      values.about.trim() !== (selectedDetail.profile?.about || "").trim();

    if (!loyaltyChanged && !prefsChanged) {
      setSelectedDetail(null);
      return;
    }

    try {
      setSaving(true);
      if (loyaltyChanged) {
        await adjustGuestLoyalty(selectedDetail.id, {
          loyaltyTier: values.loyaltyTier,
          pointsDelta: delta,
          vipNotes: values.vipNotes,
          reason: values.reason.trim() || undefined,
        });
      }
      if (prefsChanged) {
        await updateGuestPreferences(selectedDetail.id, {
          preferredRoomType: values.preferredRoomType,
          preferredBedType: values.preferredBedType,
          about: values.about,
        });
      }
      toast.success("Guest loyalty & stay preferences updated.");
      setSelectedDetail(null);
      await loadGuests();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save guest updates.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <Users className="h-4 w-4" /> Guest Relationship Management
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Guest Directory &amp; Profiles
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            View registered hotel guests, track lifetime stays and spend, manage VIP tiers, and update stay preferences.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadGuests} disabled={loading} className="rounded-xl gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-card border border-border rounded-2xl p-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search name, email, phone, city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 rounded-xl text-xs"
          />
        </div>

        <Tabs value={tierFilter} onValueChange={setTierFilter}>
          <TabsList className="h-auto bg-transparent p-0 flex flex-wrap gap-1.5">
            {["all", "Guest", "Silver", "Gold", "Platinum", "VIP"].map((tier) => (
              <TabsTrigger
                key={tier}
                value={tier}
                className="h-auto flex-none px-3 py-1.5 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-muted data-active:bg-primary data-active:text-primary-foreground dark:data-active:bg-primary dark:data-active:text-primary-foreground"
              >
                {tier === "all" ? "All Tiers" : tier}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/40 text-muted-foreground uppercase text-[10px] font-bold tracking-wider border-b border-border">
            <tr>
              <th className="py-3 px-4">Guest Profile</th>
              <th className="py-3 px-4">Contact</th>
              <th className="py-3 px-4">Loyalty Tier</th>
              <th className="py-3 px-4">Stays / Nights</th>
              <th className="py-3 px-4">Lifetime Spend</th>
              <th className="py-3 px-4">Last Check-Out</th>
              <th className="py-3 px-4 text-right">Profile</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-muted-foreground">
                  Loading guest records...
                </td>
              </tr>
            ) : guests.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-muted-foreground">
                  No matching guest accounts found.
                </td>
              </tr>
            ) : (
              guests.map((g) => (
                <tr key={g.id} className="hover:bg-muted/30 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-foreground flex items-center gap-1.5">
                      {g.isVip && <Crown className="w-3.5 h-3.5 text-amber-500" />}
                      <span>{g.fullName}</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {[g.city, g.country].filter(Boolean).join(", ") || "Bangladesh"}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 space-y-0.5">
                    <div className="flex items-center gap-1 text-foreground">
                      <Mail className="w-3 h-3 text-muted-foreground" /> {g.email}
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Phone className="w-3 h-3" /> {g.phone || "—"}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <VipTierBadge tier={g.loyaltyTier} isVip={g.isVip} notes={g.vipNotes} />
                      <span className="text-[11px] font-semibold text-foreground">
                        {g.loyaltyPoints.toLocaleString()} pts
                      </span>
                    </div>
                    {g.membershipNumber && (
                      <span className="text-[10px] font-mono text-muted-foreground block mt-0.5">
                        {g.membershipNumber}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-foreground">
                    {g.totalStays} stays • {g.totalNights} nights
                  </td>
                  <td className="py-3.5 px-4 font-bold text-emerald-600">{formatBDT(g.totalSpent)}</td>
                  <td className="py-3.5 px-4 text-muted-foreground">{g.lastStayDate || "—"}</td>
                  <td className="py-3.5 px-4 text-right">
                    <Button size="sm" variant="outline" onClick={() => handleOpenProfile(g.id)} className="rounded-xl text-xs gap-1">
                      <Eye className="w-3.5 h-3.5" /> Inspect
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={Boolean(selectedDetail)} onOpenChange={(o) => !o && setSelectedDetail(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>{selectedDetail?.fullName} — Guest Profile &amp; Stay History</DialogTitle>
          </DialogHeader>
          {selectedDetail && (
            <div className="space-y-5 text-xs pt-2">
            <form
              onSubmit={metaForm.handleSubmit(handleSaveGuestMeta)}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-muted/40 border border-border"
            >
              <div>
                <label className="font-semibold text-foreground mb-1 block">Loyalty Tier</label>
                <Controller
                  control={metaForm.control}
                  name="loyaltyTier"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={field.onChange}
                      options={LOYALTY_TIER_OPTIONS}
                      className="h-9 rounded-md px-3 text-xs"
                    />
                  )}
                />
              </div>
              <div>
                <label className="font-semibold text-foreground mb-1 block">
                  {isAdmin ? "Points Delta (+ / -)" : "Goodwill Bonus Points (max +500)"}
                </label>
                <Input
                  type="number"
                  placeholder={`Current: ${selectedDetail.profile?.loyaltyPoints ?? 0} pts`}
                  {...metaForm.register("pointsDelta")}
                />
              </div>
              <div>
                <label className="font-semibold text-foreground mb-1 block">Point Adjustment Reason</label>
                <Input placeholder="Optional unless adjusting points" {...metaForm.register("reason")} />
              </div>
              <div>
                <label className="font-semibold text-foreground mb-1 block">VIP Hospitality Notes</label>
                <Input placeholder="e.g. Airport transfer, welcome amenity" {...metaForm.register("vipNotes")} />
              </div>
              <div>
                <label className="font-semibold text-foreground mb-1 block">Preferred Room Type</label>
                <Input
                  placeholder="e.g. Executive Suite"
                  {...metaForm.register("preferredRoomType")}
                />
              </div>
              <div>
                <label className="font-semibold text-foreground mb-1 block">Preferred Bed Type</label>
                <Input placeholder="e.g. King" {...metaForm.register("preferredBedType")} />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-foreground mb-1 block">Guest Notes / Special Assistance</label>
                <Textarea rows={2} {...metaForm.register("about")} />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <Button type="submit" size="sm" disabled={saving}>
                  {saving ? "Saving..." : "Save Loyalty & Preferences"}
                </Button>
              </div>
            </form>

              <div>
                <h4 className="font-bold text-foreground mb-2 flex items-center gap-1.5">
                  <BedDouble className="w-4 h-4 text-primary" /> Reservation History ({selectedDetail.bookings.length})
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {selectedDetail.bookings.map((b) => (
                    <div key={b.id} className="p-3 rounded-xl border border-border flex items-center justify-between">
                      <div>
                        <span className="font-mono font-bold text-foreground">{b.confirmationNumber}</span>
                        <span className="ml-2 text-muted-foreground">
                          Room #{b.roomNumber} ({b.roomCategory})
                        </span>
                        <p className="text-[11px] text-muted-foreground">
                          {b.checkInDate} &rarr; {b.checkOutDate} • Source: {b.bookingSource}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-foreground block">{formatBDT(b.totalPrice)}</span>
                        <span className="text-[10px] font-semibold text-primary">
                          {b.status} • {b.isPaid ? "Paid" : "Pending"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {selectedDetail.reviews.length > 0 && (
                <div>
                  <h4 className="font-bold text-foreground mb-2 flex items-center gap-1.5">
                    <Star className="w-4 h-4 text-amber-500" /> Reviews Submitted
                  </h4>
                  <div className="space-y-2">
                    {selectedDetail.reviews.map((r) => (
                      <div key={r.id} className="p-3 rounded-xl border border-border">
                        <div className="flex justify-between font-semibold">
                          <span>Room #{r.roomNumber} ({r.roomName})</span>
                          <span className="text-amber-500">{r.rating} / 5 ★</span>
                        </div>
                        <p className="text-muted-foreground mt-1">{r.comment}</p>
                      </div>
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
