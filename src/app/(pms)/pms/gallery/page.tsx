"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import Image from "next/image";
import { useForm, Controller } from "react-hook-form";
import {
  Image as ImageIcon,
  UploadCloud,
  Trash2,
  Plus,
  Eye,
  Sparkles,
  Loader2,
  RefreshCw,
  Search,
  CheckCircle2,
  X,
} from "lucide-react";
import {
  getGalleryImages,
  getGalleryCategories,
  createGalleryImage,
  deleteGalleryImage,
  type GalleryImageItem,
} from "@/lib/gallery-api";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect } from "@/components/ui/app-select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { successToast, errorToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";

const DEFAULT_CATEGORIES = [
  "All",
  "Rooms",
  "Dining",
  "Wellness",
  "Exterior",
  "Experiences",
];

const GALLERY_CATEGORY_OPTIONS = [
  { value: "Rooms", label: "Rooms" },
  { value: "Dining", label: "Dining" },
  { value: "Wellness", label: "Wellness" },
  { value: "Exterior", label: "Exterior" },
  { value: "Experiences", label: "Experiences" },
];

type GalleryFormValues = {
  manualUrl: string;
  title: string;
  category: string;
  description: string;
  isFeatured: boolean;
  displayOrder: number;
};

export default function PMSGalleryPage() {
  const [images, setImages] = useState<GalleryImageItem[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  // Upload modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [uploadMode, setUploadMode] = useState<"file" | "url">("file");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Preview lightbox modal state
  const [previewImage, setPreviewImage] = useState<GalleryImageItem | null>(null);

  // Delete modal state
  const [imageToDelete, setImageToDelete] = useState<GalleryImageItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const addForm = useForm<GalleryFormValues>({
    defaultValues: {
      manualUrl: "",
      title: "",
      category: "Rooms",
      description: "",
      isFeatured: false,
      displayOrder: 0,
    },
  });

  // Fetch pictures
  const loadGallery = async () => {
    try {
      setLoading(true);
      const [fetchedImages, fetchedCategories] = await Promise.all([
        getGalleryImages(),
        getGalleryCategories(),
      ]);
      setImages(fetchedImages);

      const catSet = new Set(DEFAULT_CATEGORIES);
      fetchedCategories.forEach((c) => catSet.add(c));
      setCategories(Array.from(catSet));
    } catch (err: unknown) {
      errorToast("Gallery Error", err instanceof Error ? err.message : "Failed to load gallery pictures.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGallery();
  }, []);

  // Filtered images
  const filteredImages = useMemo(() => {
    return images.filter((img) => {
      const matchesCategory =
        selectedCategory === "All" ||
        img.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchesQuery =
        !searchQuery.trim() ||
        img.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        img.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        img.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesQuery;
    });
  }, [images, selectedCategory, searchQuery]);

  // Handle file select
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      errorToast("Invalid Format", "Please select a JPEG, PNG, or WebP image file.");
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      errorToast("File Too Large", "Image size cannot exceed 15 MB.");
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const handleCloseAddModal = () => {
    setIsAddModalOpen(false);
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    addForm.reset({
      manualUrl: "",
      title: "",
      category: "Rooms",
      description: "",
      isFeatured: false,
      displayOrder: 0,
    });
    setSubmitting(false);
  };

  const handleAddSubmit = async (values: GalleryFormValues) => {
    if (!values.title.trim()) {
      errorToast("Title Required", "Please enter a title for the picture.");
      return;
    }

    if (uploadMode === "file" && !selectedFile) {
      errorToast("Image Required", "Please choose an image file to upload.");
      return;
    }

    if (uploadMode === "url" && !values.manualUrl.trim()) {
      errorToast("URL Required", "Please enter an image URL.");
      return;
    }

    try {
      setSubmitting(true);
      const newImage = await createGalleryImage({
        file: uploadMode === "file" ? selectedFile : null,
        imageUrl: uploadMode === "url" ? values.manualUrl.trim() : null,
        title: values.title.trim(),
        category: values.category.trim(),
        description: values.description.trim(),
        featured: values.isFeatured,
        displayOrder: Number(values.displayOrder) || 0,
      });

      setImages((prev) => [newImage, ...prev]);
      successToast(
        "Picture Uploaded",
        `"${values.title}" was added to the hotel gallery and Cloudinary successfully.`
      );
      handleCloseAddModal();
    } catch (err: unknown) {
      errorToast("Upload Failed", err instanceof Error ? err.message : "Failed to add picture.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!imageToDelete) return;
    try {
      setIsDeleting(true);
      await deleteGalleryImage(imageToDelete.id);
      setImages((prev) => prev.filter((img) => img.id !== imageToDelete.id));
      successToast(
        "Picture Deleted",
        `"${imageToDelete.title}" has been deleted from the gallery and Cloudinary.`
      );
      setImageToDelete(null);
    } catch (err: unknown) {
      errorToast("Delete Failed", err instanceof Error ? err.message : "Failed to delete picture.");
    } finally {
      setIsDeleting(false);
    }
  };

  const totalCount = images.length;
  const featuredCount = images.filter((img) => img.featured).length;

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <ImageIcon className="h-4 w-4" /> Hotel Media & Assets
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Gallery Management
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground max-w-2xl">
            Upload, categorize, and manage high-resolution photographs showcased across
            the guest-facing gallery and landing pages. Managed images are stored securely in Cloudinary.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={loadGallery}
            disabled={loading}
            className="gap-1.5 text-xs rounded-xl"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          <Button
            size="sm"
            onClick={() => setIsAddModalOpen(true)}
            className="gap-1.5 text-xs font-bold rounded-xl shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Add Picture
          </Button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Total Pictures
          </p>
          <p className="text-2xl font-extrabold text-foreground mt-1">{totalCount}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Featured in Gallery
          </p>
          <p className="text-2xl font-extrabold text-primary mt-1">{featuredCount}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Categories
          </p>
          <p className="text-2xl font-extrabold text-foreground mt-1">
            {categories.filter((c) => c !== "All").length}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Storage Provider
          </p>
          <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-2 flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" /> Cloudinary CDN
          </p>
        </div>
      </div>

      {/* Category Pills & Search */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pt-2">
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="min-w-0">
          <TabsList className="h-auto bg-transparent p-0 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {categories.map((cat) => (
              <TabsTrigger
                key={cat}
                value={cat}
                className="h-auto flex-none shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold border border-border! bg-background text-muted-foreground hover:text-foreground hover:border-primary/40 data-active:bg-primary data-active:text-primary-foreground data-active:border-primary! data-active:shadow-xs dark:data-active:bg-primary dark:data-active:text-primary-foreground"
              >
                {cat}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Search */}
        <div className="relative min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search by title, caption..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-7 py-1.5 h-8 text-xs rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground shadow-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Grid of Images */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 py-8">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-border bg-card overflow-hidden shadow-2xs animate-pulse"
            >
              <div className="h-44 bg-muted" />
              <div className="p-3.5 space-y-2">
                <div className="h-4 w-3/4 bg-muted rounded" />
                <div className="h-3 w-1/2 bg-muted rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredImages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border py-16 text-center bg-card/40">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-3">
            <ImageIcon className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-foreground">No gallery pictures found</h3>
          <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
            {searchQuery
              ? `No pictures match your search query "${searchQuery}".`
              : selectedCategory !== "All"
              ? `No pictures found in category "${selectedCategory}".`
              : "Start by uploading pictures for the hotel gallery."}
          </p>
          <div className="mt-5">
            <Button
              size="sm"
              onClick={() => setIsAddModalOpen(true)}
              className="rounded-xl gap-1.5 text-xs font-semibold"
            >
              <Plus className="h-4 w-4" /> Upload Picture
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredImages.map((img) => (
            <div
              key={img.id}
              className="group relative flex flex-col rounded-2xl border border-border bg-card overflow-hidden shadow-2xs hover:shadow-md hover:border-primary/40 transition-all duration-200"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-muted">
                <Image
                  src={img.imageUrl || img.src}
                  alt={img.title}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 opacity-60 group-hover:opacity-80 transition-opacity" />

                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 z-10">
                  <span className="rounded-full bg-black/60 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider border border-white/10">
                    {img.category}
                  </span>

                  {img.featured && (
                    <span className="flex items-center gap-1 rounded-full bg-primary/90 text-primary-foreground backdrop-blur-md px-2 py-0.5 text-[10px] font-bold shadow-xs">
                      <Sparkles className="h-3 w-3" /> Featured
                    </span>
                  )}
                </div>

                <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 backdrop-blur-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewImage(img)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black shadow-md hover:scale-110 transition-transform"
                    title="View Full Size"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageToDelete(img)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-md hover:scale-110 transition-transform"
                    title="Delete Picture"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="p-3.5 flex flex-col flex-1">
                <h3 className="text-xs font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                  {img.title}
                </h3>
                {img.description && (
                  <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                    {img.description}
                  </p>
                )}

                <div className="mt-auto pt-3 flex items-center justify-between border-t border-border/50 text-[10px] text-muted-foreground">
                  <span>
                    {img.publicId ? "Cloudinary Asset" : "External Link"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setImageToDelete(img)}
                    className="text-destructive hover:underline font-medium flex items-center gap-1"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Picture Modal */}
      <Dialog
        open={isAddModalOpen}
        onOpenChange={(open) => {
          if (!open && !submitting) handleCloseAddModal();
        }}
      >
        <DialogContent className="sm:max-w-lg rounded-3xl p-6 gap-4 max-h-[90vh] overflow-y-auto">
          <DialogHeader className="border-b border-border pb-4 text-left">
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-primary" />
              Add Gallery Picture
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Upload to Cloudinary or specify an image URL.
            </DialogDescription>
          </DialogHeader>

          <Tabs
            value={uploadMode}
            onValueChange={(v) => setUploadMode(v as "file" | "url")}
          >
            <TabsList className="grid grid-cols-2 w-full rounded-xl bg-muted/60 p-1 h-auto text-xs font-semibold">
              <TabsTrigger
                value="file"
                className="h-auto py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground data-active:bg-background data-active:text-foreground data-active:shadow-2xs data-active:font-bold dark:data-active:bg-background"
              >
                Upload File (Cloudinary)
              </TabsTrigger>
              <TabsTrigger
                value="url"
                className="h-auto py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground data-active:bg-background data-active:text-foreground data-active:shadow-2xs data-active:font-bold dark:data-active:bg-background"
              >
                Image URL
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <form onSubmit={addForm.handleSubmit(handleAddSubmit)} className="space-y-4">
            {uploadMode === "file" ? (
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Select Picture File <span className="text-destructive">*</span>
                </label>
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />

                {previewUrl ? (
                  <div className="relative aspect-video rounded-2xl overflow-hidden border border-border bg-muted">
                    <Image
                      src={previewUrl}
                      alt="Preview"
                      fill
                      unoptimized={previewUrl.startsWith("blob:") || previewUrl.startsWith("data:")}
                      className="object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        if (previewUrl) URL.revokeObjectURL(previewUrl);
                        setPreviewUrl(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white hover:bg-destructive transition"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="cursor-pointer rounded-2xl border-2 border-dashed border-border hover:border-primary/60 bg-muted/20 hover:bg-primary/5 p-6 text-center transition-all"
                  >
                    <UploadCloud className="mx-auto h-8 w-8 text-primary mb-2" />
                    <p className="text-xs font-bold text-foreground">
                      Click to browse image
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Supports JPEG, PNG, and WebP (up to 15 MB)
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Direct Image URL <span className="text-destructive">*</span>
                </label>
                <Input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  required
                  {...addForm.register("manualUrl")}
                  className="w-full rounded-xl border border-input bg-background px-3 h-9 text-xs text-foreground shadow-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Picture Title <span className="text-destructive">*</span>
              </label>
              <Input
                type="text"
                placeholder="e.g. The Presidential Suite"
                required
                {...addForm.register("title", { required: true })}
                className="w-full rounded-xl border border-input bg-background px-3 h-9 text-xs text-foreground shadow-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Category <span className="text-destructive">*</span>
                </label>
                <Controller
                  control={addForm.control}
                  name="category"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={field.onChange}
                      options={GALLERY_CATEGORY_OPTIONS}
                      className="w-full rounded-xl border border-input bg-background px-3 h-9 text-xs text-foreground"
                    />
                  )}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Display Order (optional)
                </label>
                <Input
                  type="number"
                  min={0}
                  {...addForm.register("displayOrder", { valueAsNumber: true })}
                  className="w-full rounded-xl border border-input bg-background px-3 h-9 text-xs text-foreground shadow-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Caption / Description (optional)
              </label>
              <Textarea
                rows={2}
                placeholder="A spacious retreat with panoramic sea views and refined bespoke details..."
                {...addForm.register("description")}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground resize-none shadow-none"
              />
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer select-none rounded-xl border border-border p-3 hover:bg-muted/30 transition">
              <Controller
                control={addForm.control}
                name="isFeatured"
                render={({ field }) => (
                  <Checkbox
                    checked={Boolean(field.value)}
                    onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                  />
                )}
              />
              <div>
                <p className="text-xs font-bold text-foreground">
                  Prominent Gallery Tile (Featured)
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Showcases this picture in large 2x2 featured grids on the guest gallery.
                </p>
              </div>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCloseAddModal}
                disabled={submitting}
                className="rounded-xl text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={submitting}
                className="rounded-xl text-xs font-bold gap-1.5 shadow-sm"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Uploading to Cloudinary...
                  </>
                ) : (
                  <>
                    <UploadCloud className="h-3.5 w-3.5" />
                    Save Picture
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Preview Full Size Modal */}
      <Dialog open={Boolean(previewImage)} onOpenChange={(o) => !o && setPreviewImage(null)}>
        <DialogContent
          showCloseButton={false}
          className="sm:max-w-4xl w-full rounded-2xl overflow-hidden bg-card border border-border shadow-2xl p-0 gap-0"
        >
          {previewImage && (
            <>
              <div className="relative aspect-video w-full bg-black">
                <Image
                  src={previewImage.imageUrl || previewImage.src}
                  alt={previewImage.title}
                  fill
                  className="object-contain"
                />
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="absolute top-3 right-3 rounded-full bg-black/70 p-2 text-white hover:bg-black transition"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="p-4 sm:p-5 flex items-start justify-between gap-4">
                <div>
                  <span className="rounded-full bg-primary/10 text-primary px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                    {previewImage.category}
                  </span>
                  <DialogTitle className="text-base font-bold text-foreground mt-1">
                    {previewImage.title}
                  </DialogTitle>
                  {previewImage.description && (
                    <DialogDescription className="text-xs text-muted-foreground mt-1">
                      {previewImage.description}
                    </DialogDescription>
                  )}
                </div>

                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    const toDelete = previewImage;
                    setPreviewImage(null);
                    setImageToDelete(toDelete);
                  }}
                  className="rounded-xl text-xs gap-1.5 shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Custom Confirmation Modal for Deleting */}
      <ConfirmModal
        isOpen={!!imageToDelete}
        onClose={() => setImageToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Gallery Picture"
        description={
          imageToDelete
            ? `Are you sure you want to permanently delete "${imageToDelete.title}"? This picture will be removed from Cloudinary and will no longer appear on the guest gallery.`
            : "Are you sure you want to delete this picture?"
        }
        confirmText="Delete Picture"
        cancelText="Cancel"
        isDestructive={true}
        isLoading={isDeleting}
      />
    </div>
  );
}
