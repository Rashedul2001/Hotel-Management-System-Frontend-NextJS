"use client";

import { useCallback, useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { Edit, Plus, RefreshCw, Search, Trash2, Utensils } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { RoleGuard } from "@/providers/role-guard";
import { ROLES } from "@/lib/roles";
import { formatBDT } from "@/lib/dashboard-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

interface FoodItemRow {
  id: string;
  name: string;
  description: string;
  category: string;
  subCategory?: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
  isVegetarian: boolean;
  isSpicy: boolean;
  preparationTimeMinutes: number;
}

type FoodFormValues = {
  name: string;
  description: string;
  category: string;
  subCategory: string;
  price: string;
  imageUrl: string;
  isAvailable: boolean;
  isVegetarian: boolean;
  isSpicy: boolean;
  preparationTimeMinutes: string;
};

export default function RestaurantMenuCrudPage() {
  return (
    <RoleGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.RESTAURANT_MANAGER]}>
      <MenuCrudContent />
    </RoleGuard>
  );
}

function MenuCrudContent() {
  const [items, setItems] = useState<FoodItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FoodItemRow | null>(null);

  const form = useForm<FoodFormValues>({
    defaultValues: {
      name: "",
      description: "",
      category: "Main Courses",
      subCategory: "",
      price: "",
      imageUrl: "",
      isAvailable: true,
      isVegetarian: false,
      isSpicy: false,
      preparationTimeMinutes: "20",
    },
  });

  const loadMenu = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiFetch("/api/food?includeUnavailable=true", { cache: "no-store" });
      if (res.ok) setItems(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMenu();
  }, [loadMenu]);

  const openCreate = () => {
    setEditing(null);
    form.reset({
      name: "",
      description: "",
      category: "Main Courses",
      subCategory: "",
      price: "",
      imageUrl: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600",
      isAvailable: true,
      isVegetarian: false,
      isSpicy: false,
      preparationTimeMinutes: "20",
    });
    setModalOpen(true);
  };

  const openEdit = (it: FoodItemRow) => {
    setEditing(it);
    form.reset({
      name: it.name,
      description: it.description,
      category: it.category,
      subCategory: it.subCategory || "",
      price: String(it.price),
      imageUrl: it.imageUrl,
      isAvailable: it.isAvailable,
      isVegetarian: it.isVegetarian,
      isSpicy: it.isSpicy,
      preparationTimeMinutes: String(it.preparationTimeMinutes),
    });
    setModalOpen(true);
  };

  const handleSave = async (values: FoodFormValues) => {
    const payload = {
      name: values.name.trim(),
      description: values.description.trim(),
      category: values.category.trim(),
      subCategory: values.subCategory.trim(),
      price: Number(values.price) || 0,
      imageUrl: values.imageUrl.trim() || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600",
      isAvailable: values.isAvailable,
      isVegetarian: values.isVegetarian,
      isSpicy: values.isSpicy,
      preparationTimeMinutes: Number(values.preparationTimeMinutes) || 20,
    };

    try {
      const res = await apiFetch(editing ? `/api/food/${editing.id}` : "/api/food", {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to save dish");
      toast.success(editing ? "Menu item updated." : "Dish added to menu.");
      setModalOpen(false);
      await loadMenu();
    } catch {
      toast.error("Failed to save menu item.");
    }
  };

  const handleDelete = async (id: string) => {
    const res = await apiFetch(`/api/food/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Dish deleted.");
      await loadMenu();
    }
  };

  const filtered = items.filter((i) =>
    !search.trim()
      ? true
      : i.name.toLowerCase().includes(search.toLowerCase()) ||
        i.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <Utensils className="h-4 w-4" /> Culinary &amp; Room Service Catalog
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Restaurant Menu CRUD
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Add, edit, price, and control dish availability for Hotel Velora dining and in-room service.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadMenu} className="rounded-xl gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
          <Button size="sm" onClick={openCreate} className="rounded-xl gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Add Dish
          </Button>
        </div>
      </div>

      <div className="relative w-full sm:w-80">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search dishes..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-9 rounded-xl text-xs" />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/40 text-muted-foreground uppercase text-[10px] font-bold tracking-wider border-b border-border">
            <tr>
              <th className="py-3 px-4">Dish Name</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Prep Time</th>
              <th className="py-3 px-4">Price</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-muted/30">
                <td className="py-3.5 px-4">
                  <span className="font-bold text-foreground block">{item.name}</span>
                  <span className="text-[11px] text-muted-foreground line-clamp-1">{item.description}</span>
                </td>
                <td className="py-3.5 px-4">{item.category}</td>
                <td className="py-3.5 px-4">{item.preparationTimeMinutes} min</td>
                <td className="py-3.5 px-4 font-bold text-primary">{formatBDT(item.price)}</td>
                <td className="py-3.5 px-4">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.isAvailable ? "bg-emerald-500/15 text-emerald-600" : "bg-rose-500/15 text-rose-600"}`}>
                    {item.isAvailable ? "Available" : "Sold Out"}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right space-x-1">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(item)} className="h-8 w-8 p-0">
                    <Edit className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(item.id)} className="h-8 w-8 p-0 text-destructive">
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg rounded-2xl">
          <DialogHeader><DialogTitle>{editing ? `Edit Dish: ${editing.name}` : "Create New Dish"}</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit(handleSave)} className="space-y-3 text-xs pt-2">
            <Input required placeholder="Dish Name" {...form.register("name", { required: true })} />
            <div className="grid grid-cols-2 gap-3">
              <Input required placeholder="Category (e.g. Main Courses)" {...form.register("category", { required: true })} />
              <Input placeholder="Sub-category" {...form.register("subCategory")} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input type="number" required placeholder="Price (BDT)" {...form.register("price", { required: true })} />
              <Input type="number" required placeholder="Prep Time (mins)" {...form.register("preparationTimeMinutes", { required: true })} />
            </div>
            <Input placeholder="Image URL" {...form.register("imageUrl")} />
            <Textarea required rows={2} placeholder="Ingredients & flavor description..." {...form.register("description", { required: true })} />
            <div className="flex gap-4 pt-1">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <Controller
                  control={form.control}
                  name="isAvailable"
                  render={({ field }) => (
                    <Checkbox
                      checked={Boolean(field.value)}
                      onCheckedChange={(c) => field.onChange(Boolean(c))}
                    />
                  )}
                />
                Available
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <Controller
                  control={form.control}
                  name="isVegetarian"
                  render={({ field }) => (
                    <Checkbox
                      checked={Boolean(field.value)}
                      onCheckedChange={(c) => field.onChange(Boolean(c))}
                    />
                  )}
                />
                Vegetarian
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <Controller
                  control={form.control}
                  name="isSpicy"
                  render={({ field }) => (
                    <Checkbox
                      checked={Boolean(field.value)}
                      onCheckedChange={(c) => field.onChange(Boolean(c))}
                    />
                  )}
                />
                Spicy
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>{editing ? "Save Changes" : "Create Dish"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
