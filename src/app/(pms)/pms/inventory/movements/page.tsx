"use client";

import { useCallback, useEffect, useState } from "react";
import { History, RefreshCw } from "lucide-react";
import { getInventoryMovements, type InventoryMovementDto } from "@/lib/inventory-api";
import { formatBdDateTime } from "@/lib/date-utils";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function InventoryMovementsPage() {
  const [rows, setRows] = useState<InventoryMovementDto[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMovements = useCallback(async () => {
    try {
      setLoading(true);
      setRows(await getInventoryMovements());
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load inventory movements");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMovements();
  }, [loadMovements]);

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <History className="h-4 w-4" /> Stock Audit Ledger
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Inventory Stock Movements
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Chronological history of restocks, operational consumption, and stock adjustments in your authorized department.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadMovements} disabled={loading} className="rounded-xl gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/40 text-muted-foreground uppercase text-[10px] font-bold tracking-wider border-b border-border">
            <tr>
              <th className="py-3 px-4">Item / Dept</th>
              <th className="py-3 px-4">Movement</th>
              <th className="py-3 px-4">Change</th>
              <th className="py-3 px-4">Stock Level</th>
              <th className="py-3 px-4">Reason</th>
              <th className="py-3 px-4">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.map((m) => (
              <tr key={m.id}>
                <td className="py-3.5 px-4">
                  <span className="font-bold text-foreground block">{m.itemName}</span>
                  <span className="text-[10px] text-muted-foreground">{m.departmentScope}</span>
                </td>
                <td className="py-3.5 px-4 font-semibold">{m.type}</td>
                <td className={`py-3.5 px-4 font-bold ${m.quantityDelta >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  {m.quantityDelta >= 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                </td>
                <td className="py-3.5 px-4 text-muted-foreground">
                  {m.stockBefore} &rarr; <strong className="text-foreground">{m.stockAfter}</strong>
                </td>
                <td className="py-3.5 px-4">{m.reason || "—"}</td>
                <td className="py-3.5 px-4 text-muted-foreground">{formatBdDateTime(m.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
