import { apiFetch } from "@/lib/api";

export interface InventoryItemDto {
  id: string;
  sku?: string | null;
  itemName: string;
  category: string;
  departmentScope: string;
  departmentId?: string | null;
  departmentName?: string | null;
  currentStock: number;
  reorderThreshold: number;
  unitOfMeasure: string;
  unitCost: number;
  totalValue: number;
  isLowStock: boolean;
  supplierName?: string | null;
  notes?: string | null;
  updatedAt: string;
}

export interface InventorySummaryDto {
  lockedScope?: string | null;
  totalItems: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalValuation: number;
  scopes: Array<{
    scope: string;
    count: number;
    lowStock: number;
    valuation: number;
  }>;
}

export interface InventoryMovementDto {
  id: string;
  inventoryItemId: string;
  itemName: string;
  departmentScope: string;
  type: string;
  quantityDelta: number;
  stockBefore: number;
  stockAfter: number;
  unitCost?: number | null;
  reason?: string | null;
  createdAt: string;
}

export async function getInventoryItems(params?: {
  scope?: string;
  category?: string;
  search?: string;
  lowStockOnly?: boolean;
}): Promise<InventoryItemDto[]> {
  const qs = new URLSearchParams();
  if (params?.scope && params.scope !== "all") qs.set("scope", params.scope);
  if (params?.category && params.category !== "all") qs.set("category", params.category);
  if (params?.search) qs.set("search", params.search);
  if (params?.lowStockOnly) qs.set("lowStockOnly", "true");
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch(`/api/inventory${suffix}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load inventory items");
  return res.json();
}

export async function getInventorySummary(): Promise<InventorySummaryDto> {
  const res = await apiFetch("/api/inventory/summary", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load inventory summary");
  return res.json();
}

export async function createInventoryItem(input: {
  sku?: string;
  itemName: string;
  category: string;
  departmentScope?: string;
  currentStock: number;
  reorderThreshold: number;
  unitOfMeasure: string;
  unitCost: number;
  supplierName?: string;
  notes?: string;
}): Promise<InventoryItemDto> {
  const res = await apiFetch("/api/inventory", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to create inventory item");
  }
  return res.json();
}

export async function updateInventoryItem(
  id: string,
  input: Partial<{
    sku: string;
    itemName: string;
    category: string;
    departmentScope: string;
    reorderThreshold: number;
    unitOfMeasure: string;
    unitCost: number;
    supplierName: string;
    notes: string;
  }>
): Promise<InventoryItemDto> {
  const res = await apiFetch(`/api/inventory/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to update inventory item");
  }
  return res.json();
}

export async function recordInventoryMovement(
  id: string,
  input: {
    type: "Restock" | "Consume" | "Adjustment";
    quantity: number;
    unitCost?: number;
    reason?: string;
    recordAsExpense?: boolean;
  }
): Promise<void> {
  const res = await apiFetch(`/api/inventory/${id}/movement`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to update stock movement");
  }
}

export async function getInventoryMovements(): Promise<InventoryMovementDto[]> {
  const res = await apiFetch("/api/inventory/movements", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load stock movements");
  return res.json();
}

export async function deleteInventoryItem(id: string): Promise<void> {
  const res = await apiFetch(`/api/inventory/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete inventory item");
}
