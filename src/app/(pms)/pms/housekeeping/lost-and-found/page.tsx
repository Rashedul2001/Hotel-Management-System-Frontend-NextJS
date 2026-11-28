"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, PackageSearch, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import {
  createLostAndFoundItem,
  deleteLostAndFoundItem,
  getLostAndFoundItems,
  updateLostAndFoundItem,
  type LostAndFoundItem,
} from "@/lib/housekeeping-api";
import { useAuth } from "@/providers/AuthContext";
import { isManagerRole } from "@/lib/role-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

export default function LostAndFoundPage() {
  const { user } = useAuth();
  const canDelete = isManagerRole(user?.roles ?? []);

  const [items, setItems] = useState<LostAndFoundItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [itemName, setItemName] = useState("");
  const [locationFound, setLocationFound] = useState("");
  const [foundByName, setFoundByName] = useState("");
  const [description, setDescription] = useState("");

  const [claimItem, setClaimItem] = useState<LostAndFoundItem | null>(null);
  const [claimedGuest, setClaimedGuest] = useState("");
  const [claimedContact, setClaimedContact] = useState("");

  const loadItems = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getLostAndFoundItems({ status: statusFilter, search });
      setItems(data);
    } catch {
      toast.error("Failed to fetch Lost & Found log.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadItems(), 0);
    return () => window.clearTimeout(t);
  }, [loadItems]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createLostAndFoundItem({ itemName, locationFound, foundByName, description });
      toast.success("Item logged to Lost & Found vault.");
      setCreateOpen(false);
      setItemName("");
      setLocationFound("");
      setDescription("");
      await loadItems();
    } catch {
      toast.error("Failed to create record.");
    }
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimItem) return;
    try {
      await updateLostAndFoundItem(claimItem.id, {
        status: "Claimed",
        claimedByGuestName: claimedGuest,
        claimedByContact: claimedContact,
      });
      toast.success("Item marked as claimed.");
      setClaimItem(null);
      setClaimedGuest("");
      setClaimedContact("");
      await loadItems();
    } catch {
      toast.error("Failed to update item status.");
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <PackageSearch className="h-4 w-4" /> Housekeeping Custody Log
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Lost &amp; Found Registry
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Log forgotten guest belongings, track secure storage, and verify rightful owner claims.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadItems} disabled={loading} className="rounded-xl gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)} className="rounded-xl gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Log Found Item
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-card border border-border rounded-2xl p-3">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search item, location, guest..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-9 rounded-xl text-xs" />
        </div>
        <div className="flex gap-1.5">
          {["all", "Stored", "Claimed", "Disposed"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                statusFilter === s ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {s === "all" ? "All" : s}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/40 text-muted-foreground uppercase text-[10px] font-bold tracking-wider border-b border-border">
            <tr>
              <th className="py-3 px-4">Item Description</th>
              <th className="py-3 px-4">Location Found</th>
              <th className="py-3 px-4">Found By</th>
              <th className="py-3 px-4">Date Found</th>
              <th className="py-3 px-4">Status / Claimed By</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading ? (
              <tr><td colSpan={6} className="py-12 text-center text-muted-foreground">Loading registry...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={6} className="py-12 text-center text-muted-foreground">No items logged.</td></tr>
            ) : (
              items.map((it) => (
                <tr key={it.id} className="hover:bg-muted/30">
                  <td className="py-3.5 px-4">
                    <span className="font-bold text-foreground block">{it.itemName}</span>
                    {it.description && <span className="text-[11px] text-muted-foreground">{it.description}</span>}
                  </td>
                  <td className="py-3.5 px-4 font-medium">{it.locationFound}</td>
                  <td className="py-3.5 px-4">{it.foundByName}</td>
                  <td className="py-3.5 px-4 text-muted-foreground">{new Date(it.dateFound).toLocaleDateString()}</td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      it.status === "Claimed" ? "bg-emerald-500/15 text-emerald-600" : it.status === "Disposed" ? "bg-muted text-muted-foreground" : "bg-amber-500/15 text-amber-600"
                    }`}>
                      {it.status}
                    </span>
                    {it.claimedByGuestName && <span className="text-[11px] text-muted-foreground block mt-0.5">{it.claimedByGuestName}</span>}
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-1">
                    {it.status === "Stored" && (
                      <Button size="sm" variant="outline" onClick={() => setClaimItem(it)} className="rounded-xl text-xs gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Record Claim
                      </Button>
                    )}
                    {canDelete && (
                      <Button size="sm" variant="ghost" onClick={() => deleteLostAndFoundItem(it.id).then(loadItems)} className="h-8 w-8 p-0 text-destructive">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader><DialogTitle>Log Found Item</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3 text-xs pt-2">
            <Input required placeholder="Item Name (e.g. Black Leather Wallet)" value={itemName} onChange={(e) => setItemName(e.target.value)} />
            <Input required placeholder="Location Found (e.g. Room #304 / Poolside)" value={locationFound} onChange={(e) => setLocationFound(e.target.value)} />
            <Input placeholder="Found By Staff Name" value={foundByName} onChange={(e) => setFoundByName(e.target.value)} />
            <Textarea rows={2} placeholder="Identifying details..." value={description} onChange={(e) => setDescription(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit">Log Item</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(claimItem)} onOpenChange={(o) => !o && setClaimItem(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader><DialogTitle>Claim Item: {claimItem?.itemName}</DialogTitle></DialogHeader>
          <form onSubmit={handleClaim} className="space-y-3 text-xs pt-2">
            <Input required placeholder="Claimant Guest Name" value={claimedGuest} onChange={(e) => setClaimedGuest(e.target.value)} />
            <Input required placeholder="Guest Phone / Email Verification" value={claimedContact} onChange={(e) => setClaimedContact(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setClaimItem(null)}>Cancel</Button>
              <Button type="submit">Mark as Claimed</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
