"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award,
  Crown,
  Edit3,
  History,
  Lock,
  PlusCircle,
  RefreshCw,
  Search,
  Settings2,
  Sparkles,
  Users,
} from "lucide-react";
import {
  adjustGuestLoyalty,
  getGuestDetails,
  getGuests,
  type GuestDetailResponse,
  type GuestDirectoryItem,
} from "@/lib/guests-api";
import {
  DEFAULT_LOYALTY_PROGRAM,
  getLoyaltyProgram,
  updateLoyaltyProgram,
  type LoyaltyProgramSettings,
} from "@/lib/loyalty-api";
import { formatBDT } from "@/lib/dashboard-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AppSelect } from "@/components/ui/app-select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { VipTierBadge } from "@/components/pms/guests/vip-tier-badge";
import { useAuth } from "@/providers/AuthContext";
import { isAdminRole } from "@/lib/role-utils";
import { toast } from "sonner";

const TIER_FILTERS = [
  { value: "vip", label: "All VIP (Gold / Platinum / VIP)" },
  { value: "Silver", label: "Silver" },
  { value: "Gold", label: "Gold" },
  { value: "Platinum", label: "Platinum" },
  { value: "VIP", label: "Executive VIP" },
  { value: "all", label: "All Guests (Promote / Enroll)" },
];

const TIER_SELECT_OPTIONS = [
  { value: "Guest", label: "Guest (Standard)" },
  { value: "Silver", label: "Silver Member" },
  { value: "Gold", label: "Gold VIP" },
  { value: "Platinum", label: "Platinum Elite VIP" },
  { value: "VIP", label: "Executive / Invited VIP" },
];

const TIER_ORDER = ["Guest", "Silver", "Gold", "Platinum", "VIP"];

export default function VipGuestsPage() {
  const { user: currentUser } = useAuth();
  const isAdmin = isAdminRole(currentUser?.roles ?? []);

  const [activeTab, setActiveTab] = useState<"members" | "rules">("members");
  const [guests, setGuests] = useState<GuestDirectoryItem[]>([]);
  const [program, setProgram] = useState<LoyaltyProgramSettings | null>(null);
  const [programWarning, setProgramWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState("vip");

  // Manage / Adjust Member Modal
  const [adjustGuest, setAdjustGuest] = useState<GuestDirectoryItem | null>(null);
  const [nextTier, setNextTier] = useState("Guest");
  const [pointsDelta, setPointsDelta] = useState("");
  const [vipNotes, setVipNotes] = useState("");
  const [isVipOverride, setIsVipOverride] = useState(false);
  const [reason, setReason] = useState("");
  const [savingAdjust, setSavingAdjust] = useState(false);

  // Ledger Modal
  const [ledgerDetail, setLedgerDetail] = useState<GuestDetailResponse | null>(null);
  const [loadingLedger, setLoadingLedger] = useState(false);

  // Editable Program Rules (Admin only)
  const [draftProgram, setDraftProgram] = useState<LoyaltyProgramSettings | null>(null);
  const [savingProgram, setSavingProgram] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [guestsResult, programResult] = await Promise.allSettled([
        getGuests(),
        getLoyaltyProgram(),
      ]);

      if (guestsResult.status === "fulfilled") {
        setGuests(guestsResult.value);
      } else {
        toast.error(
          guestsResult.reason instanceof Error
            ? guestsResult.reason.message
            : "Failed to load guests directory."
        );
      }

      if (programResult.status === "fulfilled") {
        setProgram(programResult.value);
        setDraftProgram(programResult.value);
        setProgramWarning(null);
      } else {
        const msg =
          programResult.reason instanceof Error
            ? programResult.reason.message
            : "Failed to load loyalty program";
        setProgram(DEFAULT_LOYALTY_PROGRAM);
        setDraftProgram(DEFAULT_LOYALTY_PROGRAM);
        setProgramWarning(
          `${msg}. Showing default rules — ensure the latest ASP.NET Core backend is rebuilt and running.`
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void loadAll(), 0);
    return () => window.clearTimeout(t);
  }, [loadAll]);

  const kpis = useMemo(() => {
    const vipTotal = guests.filter((g) => g.isVip).length;
    const silverCount = guests.filter((g) => g.loyaltyTier === "Silver").length;
    const goldPlus = guests.filter((g) => ["Gold", "Platinum"].includes(g.loyaltyTier)).length;
    const executiveVip = guests.filter((g) => g.loyaltyTier === "VIP" || g.isVipOverride).length;
    const totalPoints = guests.reduce((sum, g) => sum + (g.loyaltyPoints ?? 0), 0);
    return { vipTotal, silverCount, goldPlus, executiveVip, totalPoints };
  }, [guests]);

  const filteredGuests = useMemo(() => {
    return guests.filter((g) => {
      if (filterMode === "vip" && !g.isVip) return false;
      if (
        filterMode !== "vip" &&
        filterMode !== "all" &&
        g.loyaltyTier.toLowerCase() !== filterMode.toLowerCase()
      ) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          g.fullName.toLowerCase().includes(q) ||
          g.email.toLowerCase().includes(q) ||
          (g.membershipNumber && g.membershipNumber.toLowerCase().includes(q)) ||
          (g.vipNotes && g.vipNotes.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [guests, filterMode, search]);

  const openManageModal = (guest: GuestDirectoryItem) => {
    setAdjustGuest(guest);
    setNextTier(guest.loyaltyTier || "Guest");
    setPointsDelta("");
    setVipNotes(guest.vipNotes || "");
    setIsVipOverride(Boolean(guest.isVipOverride || guest.loyaltyTier === "VIP"));
    setReason("");
  };

  const handleSaveAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustGuest) return;

    const parsedDelta = pointsDelta.trim() ? Number(pointsDelta) : undefined;
    if (parsedDelta !== undefined && (!Number.isFinite(parsedDelta) || !Number.isInteger(parsedDelta))) {
      toast.error("Points adjustment must be a whole number.");
      return;
    }

    if (parsedDelta && parsedDelta !== 0 && !reason.trim()) {
      toast.error("Please enter a reason when adjusting points.");
      return;
    }

    try {
      setSavingAdjust(true);
      await adjustGuestLoyalty(adjustGuest.id, {
        loyaltyTier: nextTier,
        pointsDelta: parsedDelta,
        isVipOverride: isAdmin ? isVipOverride : nextTier === "VIP" ? true : undefined,
        vipNotes,
        reason: reason.trim() || undefined,
      });
      toast.success(`Updated loyalty profile for ${adjustGuest.fullName}.`);
      setAdjustGuest(null);
      await loadAll();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update member loyalty.");
    } finally {
      setSavingAdjust(false);
    }
  };

  const openLedgerModal = async (guestId: string) => {
    try {
      setLoadingLedger(true);
      const detail = await getGuestDetails(guestId);
      setLedgerDetail(detail);
    } catch {
      toast.error("Unable to load loyalty ledger.");
    } finally {
      setLoadingLedger(false);
    }
  };

  const handleSaveProgramRules = async () => {
    if (!draftProgram) return;
    try {
      setSavingProgram(true);
      const saved = await updateLoyaltyProgram(draftProgram);
      setProgram(saved);
      setDraftProgram(saved);
      toast.success("VIP & Loyalty program rules saved.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save program rules.");
    } finally {
      setSavingProgram(false);
    }
  };

  const goodwillCap = program?.frontDeskGoodwillCap ?? 500;
  const availableTierOptions = useMemo(() => {
    if (isAdmin || !adjustGuest) return TIER_SELECT_OPTIONS;
    const curRank = TIER_ORDER.indexOf(adjustGuest.loyaltyTier || "Guest");
    return TIER_SELECT_OPTIONS.filter((opt) => TIER_ORDER.indexOf(opt.value) >= Math.max(0, curRank));
  }, [isAdmin, adjustGuest]);

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-500 mb-1">
            <Crown className="h-4 w-4" /> Priority Hospitality &amp; Rewards
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            VIP &amp; Loyalty Members
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Track tier progression, hospitality perks, points ledger, and automatic stay rewards across all registered guests.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as "members" | "rules")}
          >
            <TabsList className="rounded-xl">
              <TabsTrigger value="members" className="gap-1.5 text-xs">
                <Users className="w-3.5 h-3.5" /> Members
              </TabsTrigger>
              <TabsTrigger value="rules" className="gap-1.5 text-xs">
                <Settings2 className="w-3.5 h-3.5" /> Program Rules
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <Button variant="outline" size="sm" onClick={() => void loadAll()} disabled={loading} className="rounded-xl gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
        </div>
      </div>

      {/* KPI Summary */}
      {programWarning && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3 text-xs text-amber-700 dark:text-amber-300">
          <span>{programWarning}</span>
          <Button size="sm" variant="outline" onClick={() => void loadAll()} className="h-7 text-xs shrink-0">
            Retry
          </Button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-card border border-border shadow-2xs">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Crown className="w-3.5 h-3.5 text-amber-500" /> Total VIP Guests
          </span>
          <div className="mt-2 text-2xl font-bold text-foreground">{kpis.vipTotal}</div>
          <p className="text-xs text-muted-foreground mt-0.5">Gold, Platinum &amp; Executive VIP</p>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border shadow-2xs">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-500" /> Executive VIPs
          </span>
          <div className="mt-2 text-2xl font-bold text-purple-600 dark:text-purple-400">
            {kpis.executiveVip}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{kpis.goldPlus} Gold / Platinum earned</p>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border shadow-2xs">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-sky-500" /> Silver Members
          </span>
          <div className="mt-2 text-2xl font-bold text-foreground">{kpis.silverCount}</div>
          <p className="text-xs text-muted-foreground mt-0.5">5% member room rate discount</p>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border shadow-2xs">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Active Points Pool
          </span>
          <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {kpis.totalPoints.toLocaleString()} pts
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Worth {formatBDT(Math.round(kpis.totalPoints * (program?.bdtPerPointRedeem ?? 1)))}
          </p>
        </div>
      </div>

      {activeTab === "members" ? (
        <>
          {/* Filter Bar */}
          <div className="p-4 rounded-2xl bg-card border border-border shadow-2xs flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search guest, email, VEL-LOY ID, notes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 rounded-xl text-xs"
              />
            </div>

            <div className="w-full sm:w-64">
              <AppSelect
                value={filterMode}
                onValueChange={setFilterMode}
                options={TIER_FILTERS}
                className="h-9 rounded-xl px-3 text-xs"
              />
            </div>
          </div>

          {/* Members Cards Grid */}
          {loading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Loading VIP &amp; loyalty directory...
            </div>
          ) : filteredGuests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
              No matching guests found. Switch filter to &ldquo;All Guests (Promote / Enroll)&rdquo; to promote an existing guest.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredGuests.map((g) => (
                <div
                  key={g.id}
                  className={`rounded-2xl border bg-card p-5 space-y-3.5 shadow-2xs transition-all ${
                    g.isVip ? "border-amber-500/35" : "border-border"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-foreground flex items-center gap-1.5 truncate">
                        {g.isVip && <Crown className="w-4 h-4 text-amber-500 shrink-0" />}
                        <span className="truncate">{g.fullName}</span>
                      </h3>
                      <p className="text-xs text-muted-foreground truncate">{g.email}</p>
                      {g.membershipNumber && (
                        <span className="inline-block mt-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                          {g.membershipNumber}
                        </span>
                      )}
                    </div>
                    <VipTierBadge tier={g.loyaltyTier} isVip={g.isVip} notes={g.vipNotes} />
                  </div>

                  <div className="grid grid-cols-4 gap-2 pt-2.5 text-xs border-t border-border">
                    <div>
                      <span className="text-muted-foreground block text-[10px]">Stays</span>
                      <span className="font-bold">{g.totalStays}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[10px]">Spendable</span>
                      <span className="font-bold text-primary">{g.loyaltyPoints.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[10px]">Lifetime</span>
                      <span className="font-semibold">{(g.lifetimePoints ?? g.loyaltyPoints).toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[10px]">Spend</span>
                      <span className="font-bold text-emerald-600">{formatBDT(g.totalSpent)}</span>
                    </div>
                  </div>

                  {g.vipNotes ? (
                    <p className="text-[11px] p-2.5 rounded-xl bg-amber-500/5 border border-amber-500/20 text-foreground italic">
                      &ldquo;{g.vipNotes}&rdquo;
                    </p>
                  ) : g.preferredRoomType ? (
                    <p className="text-[11px] text-muted-foreground">
                      Preferred Room: <span className="font-medium text-foreground">{g.preferredRoomType}</span>
                    </p>
                  ) : null}

                  <div className="flex items-center justify-between pt-2 border-t border-border/60">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void openLedgerModal(g.id)}
                      disabled={loadingLedger}
                      className="text-xs gap-1 h-8 px-2 text-muted-foreground hover:text-foreground"
                    >
                      <History className="w-3.5 h-3.5" /> Ledger
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openManageModal(g)}
                      className="text-xs gap-1.5 h-8 rounded-xl"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Manage VIP / Pts
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Program Rules Tab */
        <div className="space-y-5">
          {!isAdmin && (
            <div className="p-3.5 rounded-xl bg-muted/50 border border-border flex items-center gap-2.5 text-xs text-muted-foreground">
              <Lock className="w-4 h-4 text-primary shrink-0" />
              Program discount percentages, points earn rates, and tier thresholds are read-only for Front Desk Management. Contact Admin to adjust hotel policy.
            </div>
          )}

          {draftProgram && (
            <>
              <div className="rounded-2xl bg-card border border-border p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-foreground">Points &amp; Redemption Rules</h2>
                    <p className="text-xs text-muted-foreground">
                      Controls stay completion earning, checkout point value, and Front Desk goodwill limits.
                    </p>
                  </div>
                  {isAdmin && (
                    <Button size="sm" onClick={() => void handleSaveProgramRules()} disabled={savingProgram}>
                      {savingProgram ? "Saving..." : "Save Program Rules"}
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                  <div>
                    <label className="font-semibold block mb-1">Base Earn (pts / ৳1,000)</label>
                    <Input
                      type="number"
                      min={1}
                      disabled={!isAdmin}
                      value={draftProgram.basePointsPer1000Bdt}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        setDraftProgram({ ...draftProgram, basePointsPer1000Bdt: Number.isFinite(n) ? Math.max(0, n) : 0 });
                      }}
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">Redeem Value (BDT / pt)</label>
                    <Input
                      type="number"
                      min={0}
                      step="0.5"
                      disabled={!isAdmin}
                      value={draftProgram.bdtPerPointRedeem}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        setDraftProgram({ ...draftProgram, bdtPerPointRedeem: Number.isFinite(n) ? Math.max(0, n) : 0 });
                      }}
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">Max Redeem Cap (%)</label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      disabled={!isAdmin}
                      value={draftProgram.maxRedeemPercentage}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        setDraftProgram({ ...draftProgram, maxRedeemPercentage: Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0 });
                      }}
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">Min Redeemable Points</label>
                    <Input
                      type="number"
                      min={0}
                      disabled={!isAdmin}
                      value={draftProgram.minRedeemPoints}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        setDraftProgram({ ...draftProgram, minRedeemPoints: Number.isFinite(n) ? Math.max(0, n) : 0 });
                      }}
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">Front Desk Cap (pts)</label>
                    <Input
                      type="number"
                      min={0}
                      disabled={!isAdmin}
                      value={draftProgram.frontDeskGoodwillCap}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        setDraftProgram({ ...draftProgram, frontDeskGoodwillCap: Number.isFinite(n) ? Math.max(0, n) : 0 });
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {draftProgram.tiers.map((tier, idx) => (
                  <div key={tier.name} className="rounded-2xl bg-card border border-border p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-foreground">{tier.name}</h3>
                        <p className="text-xs text-muted-foreground">{tier.label}</p>
                      </div>
                      <VipTierBadge tier={tier.name} isVip={tier.isVipTier} />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div>
                        <label className="text-muted-foreground block mb-1">Discount (%)</label>
                        <Input
                          type="number"
                          disabled={!isAdmin}
                          value={tier.discountPercentage}
                          onChange={(e) => {
                            const updated = [...draftProgram.tiers];
                            updated[idx] = { ...tier, discountPercentage: Number(e.target.value) || 0 };
                            setDraftProgram({ ...draftProgram, tiers: updated });
                          }}
                        />
                      </div>
                      <div>
                        <label className="text-muted-foreground block mb-1">Earn Multiplier</label>
                        <Input
                          type="number"
                          min={0}
                          disabled={!isAdmin}
                          value={tier.earnMultiplier}
                          step="0.1"
                          onChange={(e) => {
                            const updated = [...draftProgram.tiers];
                            const n = Number(e.target.value);
                            updated[idx] = { ...tier, earnMultiplier: Number.isFinite(n) ? Math.max(0, n) : 0 };
                            setDraftProgram({ ...draftProgram, tiers: updated });
                          }}
                        />
                      </div>
                      {!tier.manualOnly && (
                        <>
                          <div>
                            <label className="text-muted-foreground block mb-1">Min Lifetime Pts</label>
                            <Input
                              type="number"
                              disabled={!isAdmin}
                              value={tier.minLifetimePoints}
                              onChange={(e) => {
                                const updated = [...draftProgram.tiers];
                                updated[idx] = { ...tier, minLifetimePoints: Number(e.target.value) || 0 };
                                setDraftProgram({ ...draftProgram, tiers: updated });
                              }}
                            />
                          </div>
                          <div>
                            <label className="text-muted-foreground block mb-1">Min Stays</label>
                            <Input
                              type="number"
                              disabled={!isAdmin}
                              value={tier.minCompletedStays}
                              onChange={(e) => {
                                const updated = [...draftProgram.tiers];
                                updated[idx] = { ...tier, minCompletedStays: Number(e.target.value) || 0 };
                                setDraftProgram({ ...draftProgram, tiers: updated });
                              }}
                            />
                          </div>
                        </>
                      )}
                    </div>

                    <ul className="space-y-1 text-[11px] text-muted-foreground pt-2 border-t border-border">
                      {tier.perks.map((perk) => (
                        <li key={perk}>• {perk}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Manage Member Loyalty Modal */}
      <Dialog open={Boolean(adjustGuest)} onOpenChange={(o) => !o && !savingAdjust && setAdjustGuest(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Manage VIP &amp; Loyalty — {adjustGuest?.fullName}</DialogTitle>
            <DialogDescription className="text-xs">
              Current balance: {adjustGuest?.loyaltyPoints.toLocaleString() ?? 0} pts •{" "}
              {isAdmin
                ? "Admin access: full tier, deduction, and point adjustment authority."
                : `Front Desk Manager: can promote/edit VIP notes and award up to +${goodwillCap} service-recovery pts.`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveAdjustment} className="space-y-3 text-xs pt-2">
            <div>
              <label className="font-semibold block mb-1">Membership Tier</label>
              <AppSelect
                value={nextTier}
                onValueChange={setNextTier}
                options={availableTierOptions}
                className="h-9 rounded-md px-3 text-xs"
              />
            </div>

            {isAdmin && (
              <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVipOverride}
                  onChange={(e) => setIsVipOverride(e.target.checked)}
                />
                <span>Lock VIP status (prevent automatic tier changes)</span>
              </label>
            )}

            <div>
              <label className="font-semibold block mb-1 flex items-center gap-1">
                <PlusCircle className="w-3.5 h-3.5 text-primary" />
                {isAdmin ? "Points Delta (+ bonus / - deduct)" : `Goodwill Bonus Points (0 to +${goodwillCap})`}
              </label>
              <Input
                type="number"
                min={isAdmin ? undefined : 0}
                max={isAdmin ? undefined : goodwillCap}
                placeholder={isAdmin ? "e.g. 500 or -200 (leave blank for no change)" : `e.g. 250 (max +${goodwillCap})`}
                value={pointsDelta}
                onChange={(e) => setPointsDelta(e.target.value)}
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">
                Adjustment Reason{" "}
                <span className="font-normal text-muted-foreground">(required when adjusting points)</span>
              </label>
              <Input
                placeholder="e.g. Room setup delay recovery / Executive invitation"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">VIP Hospitality &amp; Welcome Notes</label>
              <Textarea
                rows={2}
                placeholder="e.g. Airport pickup requested, sparkling water welcome amenity, prefers high floor"
                value={vipNotes}
                onChange={(e) => setVipNotes(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button type="button" variant="outline" size="sm" onClick={() => setAdjustGuest(null)} disabled={savingAdjust}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={savingAdjust}>
                {savingAdjust ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Points Ledger Modal */}
      <Dialog open={Boolean(ledgerDetail)} onOpenChange={(o) => !o && setLedgerDetail(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>{ledgerDetail?.fullName} — Points &amp; VIP Ledger</DialogTitle>
            <DialogDescription className="text-xs">
              Membership ID: {ledgerDetail?.profile?.membershipNumber || "Pending"} • Balance:{" "}
              {ledgerDetail?.profile?.loyaltyPoints?.toLocaleString() ?? 0} pts
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 text-xs pt-2">
            {!ledgerDetail?.loyaltyTransactions || ledgerDetail.loyaltyTransactions.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground border border-dashed border-border rounded-xl">
                No loyalty point transactions recorded yet.
              </div>
            ) : (
              ledgerDetail.loyaltyTransactions.map((tx) => (
                <div key={tx.id} className="p-3 rounded-xl border border-border flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-semibold text-foreground block">{tx.description}</span>
                    <span className="text-[11px] text-muted-foreground">
                      {tx.transactionType} • {new Date(tx.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`font-bold block ${
                        tx.pointsDelta >= 0 ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta} pts
                    </span>
                    <span className="text-[10px] text-muted-foreground">Bal: {tx.balanceAfter}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
