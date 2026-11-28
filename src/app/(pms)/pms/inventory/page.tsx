"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ArrowDownUp, Edit, Package, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import {
  createInventoryItem,
  deleteInventoryItem,
  getInventoryItems,
  getInventorySummary,
  recordInventoryMovement,
  updateInventoryItem,
  type InventoryItemDto,
  type InventorySummaryDto,
} from "@/lib/inventory-api";
import { useAuth } from "@/providers/AuthContext";
import { isAdminRole, isManagerRole } from "@/lib/role-utils";
import { formatBDT } from "@/lib/dashboard-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

export default function DepartmentInventoryPage() {
  const { user } = useAuth();
  const isAdmin = isAdminRole(user?.roles ?? []);
  const canEdit = isManagerRole(user?.roles ?? []);

  const [items, setItems] = useState<InventoryItemDto[]>([]);
  const [summary, setSummary] = useState<InventorySummaryDto | null>(null);
  const [scopeFilter, setScopeFilter] = useState("all");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItemDto | null>(null);
  const [form, setForm] = useState({
    sku: "",
    itemName: "",
    category: "Supplies",
    departmentScope: "HotelService",
    currentStock: "10",
    reorderThreshold: "5",
    unitOfMeasure: "Units",
    unitCost: "0",
    supplierName: "",
    notes: "",
  });

  const [movementTarget, setMovementTarget] = useState<InventoryItemDto | null>(null);
  const [movType, setMovType] = useState<"Restock" | "Consume" | "Adjustment">("Restock");
  const [movQty, setMovQty] = useState("1");
  const [movReason, setMovReason] = useState("");
  const [recordExpense, setRecordExpense] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [rows, sum] = await Promise.all([
        getInventoryItems({
          scope: isAdmin ? scopeFilter : undefined,
          search: search || undefined,
          lowStockOnly,
        }),
        getInventorySummary(),
      ]);
      setItems(rows);
      setSummary(sum);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }, [isAdmin, scopeFilter, search, lowStockOnly]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(t);
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      sku: "",
      itemName: "",
      category: "Supplies",
      departmentScope: summary?.lockedScope || "HotelService",
      currentStock: "10",
      reorderThreshold: "5",
      unitOfMeasure: "Units",
      unitCost: "0",
      supplierName: "",
      notes: "",
    });
    setModalOpen(true);
  };

  const openEdit = (it: InventoryItemDto) => {
    setEditing(it);
    setForm({
      sku: it.sku || "",
      itemName: it.itemName,
      category: it.category,
      departmentScope: it.departmentScope,
      currentStock: String(it.currentStock),
      reorderThreshold: String(it.reorderThreshold),
      unitOfMeasure: it.unitOfMeasure,
      unitCost: String(it.unitCost),
      supplierName: it.supplierName || "",
      notes: it.notes || "",
    });
    setModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await updateInventoryItem(editing.id, {
          sku: form.sku,
          itemName: form.itemName,
          category: form.category,
          departmentScope: form.departmentScope,
          reorderThreshold: Number(form.reorderThreshold),
          unitOfMeasure: form.unitOfMeasure,
          unitCost: Number(form.unitCost),
          supplierName: form.supplierName,
          notes: form.notes,
        });
        toast.success("Inventory item updated.");
      } else {
        await createInventoryItem({
          sku: form.sku || undefined,
          itemName: form.itemName,
          category: form.category,
          departmentScope: form.departmentScope,
          currentStock: Number(form.currentStock),
          reorderThreshold: Number(form.reorderThreshold),
          unitOfMeasure: form.unitOfMeasure,
          unitCost: Number(form.unitCost),
          supplierName: form.supplierName || undefined,
          notes: form.notes || undefined,
        });
        toast.success("Inventory item added.");
      }
      setModalOpen(false);
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save item");
    }
  };

  const handleMovementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movementTarget) return;
    try {
      await recordInventoryMovement(movementTarget.id, {
        type: movType,
        quantity: Number(movQty),
        reason: movReason || undefined,
        recordAsExpense: recordExpense,
      });
      toast.success("Stock level updated!");
      setMovementTarget(null);
      setMovReason("");
      window.dispatchEvent(new Event("velora:notifications-updated"));
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Stock movement failed");
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <Package className="h-4 w-4" />
            {summary?.lockedScope ? `${summary.lockedScope} Department Stock` : "Department Inventory Control"}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Inventory &amp; Supplies
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Manage department stock levels, minimum reorder alerts, supplier pricing, and restock/consumption logs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadData} disabled={loading} className="rounded-xl gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
          {canEdit && (
            <Button size="sm" onClick={openCreate} className="rounded-xl gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Add Item
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Total Items Tracked</span>
          <p className="text-2xl font-black mt-1">{summary?.totalItems ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Low Stock Alerts
          </span>
          <p className="text-2xl font-black text-amber-600 mt-1">{summary?.lowStockCount ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Out of Stock</span>
          <p className="text-2xl font-black text-rose-600 mt-1">{summary?.outOfStockCount ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <span className="text-xs text-muted-foreground">Stock Valuation</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">{formatBDT(summary?.totalValuation || 0)}</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-card border border-border rounded-2xl p-3">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search SKU, item, supplier..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-9 rounded-xl text-xs" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <select
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value)}
              className="h-8 rounded-xl border border-input bg-background px-3 text-xs font-semibold"
            >
              <option value="all">All Departments</option>
              <option value="HotelService">HotelService (Housekeeping/Maint)</option>
              <option value="Restaurant">Restaurant</option>
              <option value="FrontDesk">FrontDesk</option>
              <option value="Finance">Finance</option>
            </select>
          )}
          <button
            type="button"
            onClick={() => setLowStockOnly(!lowStockOnly)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
              lowStockOnly ? "bg-amber-500 text-white" : "border border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            Low Stock Only
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/40 text-muted-foreground uppercase text-[10px] font-bold tracking-wider border-b border-border">
            <tr>
              <th className="py-3 px-4">Item / SKU</th>
              <th className="py-3 px-4">Department</th>
              <th className="py-3 px-4">Stock Level</th>
              <th className="py-3 px-4">Unit Cost</th>
              <th className="py-3 px-4">Supplier</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {items.map((it) => (
              <tr key={it.id} className="hover:bg-muted/30">
                <td className="py-3.5 px-4">
                  <span className="font-bold text-foreground block">{it.itemName}</span>
                  <span className="font-mono text-[10px] text-muted-foreground">{it.sku} • {it.category}</span>
                </td>
                <td className="py-3.5 px-4">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-muted">{it.departmentScope}</span>
                </td>
                <td className="py-3.5 px-4">
                  <span className={`font-bold ${it.isLowStock ? "text-rose-600" : "text-emerald-600"}`}>
                    {it.currentStock} {it.unitOfMeasure}
                  </span>
                  <span className="text-[10px] text-muted-foreground block">Min threshold: {it.reorderThreshold}</span>
                </td>
                <td className="py-3.5 px-4 font-semibold">{formatBDT(it.unitCost)}</td>
                <td className="py-3.5 px-4 text-muted-foreground">{it.supplierName || "—"}</td>
                <td className="py-3.5 px-4 text-right space-x-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setMovementTarget(it);
                      setMovType("Restock");
                      setMovQty("1");
                    }}
                    className="rounded-xl text-xs gap-1"
                  >
                    <ArrowDownUp className="w-3 h-3" /> Stock
                  </Button>
                  {canEdit && (
                    <>
                      <Button size="sm" variant="ghost" onClick={() => openEdit(it)} className="h-8 w-8 p-0">
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => deleteInventoryItem(it.id).then(loadData)} className="h-8 w-8 p-0 text-destructive">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader><DialogTitle>{editing ? `Edit: ${editing.itemName}` : "New Inventory Item"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSaveItem} className="space-y-3 text-xs pt-2">
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="SKU (auto if blank)" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
              <Input required placeholder="Item Name *" value={form.itemName} onChange={(e) => setForm({ ...form, itemName: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input required placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              {isAdmin && (
                <select value={form.departmentScope} onChange={(e) => setForm({ ...form, departmentScope: e.target.value })} className="h-9 rounded-md border border-input bg-background px-3">
                  <option value="HotelService">HotelService</option>
                  <option value="Restaurant">Restaurant</option>
                  <option value="FrontDesk">FrontDesk</option>
                  <option value="Finance">Finance</option>
                </select>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {!editing && <Input type="number" required placeholder="Initial Stock" value={form.currentStock} onChange={(e) => setForm({ ...form, currentStock: e.target.value })} />}
              <Input type="number" required placeholder="Reorder Min" value={form.reorderThreshold} onChange={(e) => setForm({ ...form, reorderThreshold: e.target.value })} />
              <Input required placeholder="Unit (pcs/liters)" value={form.unitOfMeasure} onChange={(e) => setForm({ ...form, unitOfMeasure: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input type="number" step="any" placeholder="Unit Cost (BDT)" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: e.target.value })} />
              <Input placeholder="Supplier Name" value={form.supplierName} onChange={(e) => setForm({ ...form, supplierName: e.target.value })} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit">Save Item</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(movementTarget)} onOpenChange={(o) => !o && setMovementTarget(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader><DialogTitle>Stock Movement: {movementTarget?.itemName}</DialogTitle></DialogHeader>
          <form onSubmit={handleMovementSubmit} className="space-y-3 text-xs pt-2">
            <select value={movType} onChange={(e) => setMovType(e.target.value as "Restock" | "Consume" | "Adjustment")} className="w-full h-9 rounded-md border border-input bg-background px-3">
              <option value="Restock">Restock (+ Add Stock)</option>
              <option value="Consume">Consume / Issue (- Deduct Stock)</option>
              <option value="Adjustment">Audit Set Exact Count</option>
            </select>
            <Input type="number" min={1} required placeholder="Quantity" value={movQty} onChange={(e) => setMovQty(e.target.value)} />
            <Input placeholder="Reason / Purchase Ref" value={movReason} onChange={(e) => setMovReason(e.target.value)} />
            {movType === "Restock" && canEdit && (
              <label className="flex items-center gap-2 cursor-pointer text-[11px]">
                <input type="checkbox" checked={recordExpense} onChange={(e) => setRecordExpense(e.target.checked)} />
                Record restock cost automatically in Finance Expenses
              </label>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setMovementTarget(null)}>Cancel</Button>
              <Button type="submit">Apply Movement</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
