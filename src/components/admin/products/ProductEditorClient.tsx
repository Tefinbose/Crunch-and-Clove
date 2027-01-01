"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Plus,
  Save,
  Send,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";
import { useConfirmDialog } from "@/components/admin/shared/ConfirmDialog";
import { slugifyText } from "@/lib/utils/slug";

type CategoryOption = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
};

type VariantRow = {
  id?: string;
  sku: string;
  weightGrams: number;
  price: string;
  compareAtPrice: string;
  stock: number;
  lowStockLimit: number;
  isActive: boolean;
};

type ImageRow = {
  id?: string;
  url: string;
  alt: string;
  sortOrder: number;
  isPrimary: boolean;
};

type ProductStatusValue = "DRAFT" | "ACTIVE" | "ARCHIVED";

type ProductEditorProps = {
  mode: "create" | "edit";
  productId?: string;
};

export default function ProductEditorClient({
  mode,
  productId,
}: ProductEditorProps) {
  const router = useRouter();
  const { pushToast } = useToast();
  const { confirm } = useConfirmDialog();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [cloudinaryReady, setCloudinaryReady] = useState(false);
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  const [slugLocked, setSlugLocked] = useState(mode === "edit");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [allergenInfo, setAllergenInfo] = useState("");
  const [nutritionInfo, setNutritionInfo] = useState("");
  const [storageInfo, setStorageInfo] = useState("");
  const [shelfLife, setShelfLife] = useState("");
  const [originCountry, setOriginCountry] = useState("");
  const [spiceLevel, setSpiceLevel] = useState(0);
  const [accentColor, setAccentColor] = useState("#D4AF37");

  const [status, setStatus] = useState<ProductStatusValue>("DRAFT");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");

  const [images, setImages] = useState<ImageRow[]>([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newImageAlt, setNewImageAlt] = useState("");

  const [variants, setVariants] = useState<VariantRow[]>(
    mode === "create"
      ? [
          {
            sku: "",
            weightGrams: 200,
            price: "",
            compareAtPrice: "",
            stock: 0,
            lowStockLimit: 5,
            isActive: true,
          },
        ]
      : [],
  );
  const [savedVariantsSnapshot, setSavedVariantsSnapshot] = useState<
    VariantRow[]
  >([]);

  // Add-variant form (used in edit mode)
  const [addVarOpen, setAddVarOpen] = useState(false);
  const [newVar, setNewVar] = useState<VariantRow>({
    sku: "",
    weightGrams: 200,
    price: "",
    compareAtPrice: "",
    stock: 0,
    lowStockLimit: 5,
    isActive: true,
  });

  const applyLoadedProduct = useCallback(
    (p: {
      name: string;
      slug: string;
      categoryId: string;
      shortDescription: string | null;
      description: string;
      ingredients: string | null;
      allergenInfo: string | null;
      nutritionInfo: string | null;
      storageInfo: string | null;
      shelfLife: string | null;
      originCountry: string | null;
      spiceLevel: number;
      accentColor: string | null;
      status: ProductStatusValue;
      isFeatured: boolean;
      isBestSeller: boolean;
      isNewArrival: boolean;
      metaTitle: string | null;
      metaDescription: string | null;
      images: {
        id: string;
        url: string;
        alt: string | null;
        sortOrder: number;
        isPrimary: boolean;
      }[];
      variants: {
        id: string;
        sku: string;
        weightGrams: number;
        price: number | null;
        compareAtPrice: number | null;
        stock: number;
        lowStockLimit: number;
        isActive: boolean;
      }[];
    }) => {
      setName(p.name);
      setSlug(p.slug);
      setCategoryId(p.categoryId);
      setShortDescription(p.shortDescription ?? "");
      setDescription(p.description ?? "");
      setIngredients(p.ingredients ?? "");
      setAllergenInfo(p.allergenInfo ?? "");
      setNutritionInfo(p.nutritionInfo ?? "");
      setStorageInfo(p.storageInfo ?? "");
      setShelfLife(p.shelfLife ?? "");
      setOriginCountry(p.originCountry ?? "");
      setSpiceLevel(p.spiceLevel ?? 0);
      setAccentColor(p.accentColor ?? "#D4AF37");
      setStatus(p.status);
      setIsFeatured(p.isFeatured);
      setIsBestSeller(p.isBestSeller);
      setIsNewArrival(p.isNewArrival);
      setMetaTitle(p.metaTitle ?? "");
      setMetaDescription(p.metaDescription ?? "");
      setImages(
        p.images.map((img) => ({
          id: img.id,
          url: img.url,
          alt: img.alt ?? "",
          sortOrder: img.sortOrder,
          isPrimary: img.isPrimary,
        })),
      );
      const mappedVariants = p.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        weightGrams: v.weightGrams,
        price: v.price !== null ? String(v.price) : "",
        compareAtPrice:
          v.compareAtPrice !== null ? String(v.compareAtPrice) : "",
        stock: v.stock,
        lowStockLimit: v.lowStockLimit,
        isActive: v.isActive,
      }));
      setVariants(mappedVariants);
      setSavedVariantsSnapshot(mappedVariants);
    },
    [],
  );

  useEffect(() => {
    let active = true;
    const reqs: Promise<unknown>[] = [
      fetch("/api/v1/admin/categories", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null,
      ),
      fetch("/api/v1/admin/uploads", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null,
      ),
    ];

    if (mode === "edit" && productId) {
      reqs.push(
        fetch(`/api/v1/admin/products/${productId}`, {
          cache: "no-store",
        }).then((r) => (r.ok ? r.json() : null)),
      );
    }

    Promise.all(reqs)
      .then(([catJson, upJson, prodJson]) => {
        if (!active) return;
        const catRes = catJson as {
          success?: boolean;
          data?: { categories?: CategoryOption[] };
        } | null;
        if (catRes?.success) {
          const list = catRes.data?.categories ?? [];
          setCategories(list);
          if (mode === "create" && list[0]) {
            setCategoryId((prev) => prev || list[0].id);
          }
        }
        const upRes = upJson as {
          success?: boolean;
          data?: { cloudinaryConfigured?: boolean };
        } | null;
        if (upRes?.success) {
          setCloudinaryReady(Boolean(upRes.data?.cloudinaryConfigured));
        }
        const prodRes = prodJson as {
          success?: boolean;
          data?: { product?: Parameters<typeof applyLoadedProduct>[0] };
        } | null;
        if (mode === "edit" && prodRes?.success && prodRes.data?.product) {
          applyLoadedProduct(prodRes.data.product);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [mode, productId, applyLoadedProduct]);

  // Client-side preview of publish readiness (server re-enforces authoritatively)
  const publishIssues: string[] = [];
  if (name.trim().length < 2) publishIssues.push("Product name is required.");
  if (description.trim().length < 10)
    publishIssues.push("Detailed description (10+ characters) is required.");
  const selectedCat = categories.find((c) => c.id === categoryId);
  if (!selectedCat) publishIssues.push("Category is required.");
  else if (!selectedCat.isActive)
    publishIssues.push("Selected category is inactive.");
  if (images.length === 0)
    publishIssues.push("At least one product image is required.");
  const pendingNewVarReady = (() => {
    if (mode !== "edit" || !addVarOpen) return false;
    const num = newVar.price.trim() === "" ? null : Number(newVar.price);
    return (
      newVar.sku.trim().length >= 2 &&
      newVar.isActive &&
      num !== null &&
      Number.isFinite(num) &&
      num > 0
    );
  })();

  const hasValidActiveVariant =
    pendingNewVarReady ||
    variants.some((v) => {
      const num = v.price.trim() === "" ? null : Number(v.price);
      return v.isActive && num !== null && Number.isFinite(num) && num > 0;
    });
  if (!hasValidActiveVariant) {
    publishIssues.push(
      "At least one active variant with a price > ₹0 is required.",
    );
  }

  const refreshProduct = async () => {
    if (!productId) return;
    const res = await fetch(`/api/v1/admin/products/${productId}`, {
      cache: "no-store",
    });
    const json = await res.json();
    if (res.ok && json.success && json.data?.product) {
      applyLoadedProduct(json.data.product);
    }
  };

  const submitProduct = async (targetStatus: ProductStatusValue) => {
    if (targetStatus === "ACTIVE" && publishIssues.length > 0) {
      pushToast({
        type: "error",
        title: "Cannot publish yet",
        description: publishIssues.join(" "),
      });
      return;
    }

    setSaving(true);
    try {
      if (mode === "create") {
        const cleanedVariants = variants.filter((v) => {
          const isBlank =
            v.sku.trim() === "" &&
            v.price.trim() === "" &&
            v.compareAtPrice.trim() === "" &&
            Number(v.stock) === 0;
          return targetStatus === "ACTIVE" || !isBlank;
        });

        const res = await fetch("/api/v1/admin/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            slug,
            categoryId,
            shortDescription: shortDescription || null,
            description,
            ingredients: ingredients || null,
            allergenInfo: allergenInfo || null,
            nutritionInfo: nutritionInfo || null,
            storageInfo: storageInfo || null,
            shelfLife: shelfLife || null,
            originCountry: originCountry || null,
            spiceLevel: Number(spiceLevel) || 0,
            accentColor: accentColor || null,
            status: targetStatus,
            isFeatured,
            isBestSeller,
            isNewArrival,
            metaTitle: metaTitle || null,
            metaDescription: metaDescription || null,
            images: images.map((img, i) => ({
              url: img.url,
              alt: img.alt || null,
              sortOrder: i,
              isPrimary: img.isPrimary,
            })),
            variants: cleanedVariants.map((v) => ({
              sku: v.sku,
              weightGrams: Number(v.weightGrams),
              price: v.price.trim() === "" ? null : Number(v.price),
              compareAtPrice:
                v.compareAtPrice.trim() === ""
                  ? null
                  : Number(v.compareAtPrice),
              stock: Number(v.stock) || 0,
              lowStockLimit: Number(v.lowStockLimit) || 5,
              isActive: v.isActive,
            })),
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          pushToast({
            type: "error",
            title: "Could not create product",
            description:
              json.error?.details?.[0]?.message ??
              json.message ??
              "Please verify all required fields.",
          });
          return;
        }
        pushToast({
          type: "success",
          title:
            targetStatus === "ACTIVE"
              ? "Product created and published"
              : "Product saved as draft",
        });
        router.push(`/admin/products/${json.data.product.id}/edit`);
        return;
      }

      if (!productId) return;

      // Save any pending new variant form that was filled out before clicking Save
      if (
        addVarOpen &&
        (newVar.sku.trim() !== "" || newVar.price.trim() !== "")
      ) {
        const varRes = await fetch(
          `/api/v1/admin/products/${productId}/variants`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sku: newVar.sku,
              weightGrams: Number(newVar.weightGrams),
              price: newVar.price.trim() === "" ? null : Number(newVar.price),
              compareAtPrice:
                newVar.compareAtPrice.trim() === ""
                  ? null
                  : Number(newVar.compareAtPrice),
              stock: Number(newVar.stock) || 0,
              lowStockLimit: Number(newVar.lowStockLimit) || 5,
              isActive: newVar.isActive,
            }),
          },
        );
        const varJson = await varRes.json();
        if (!varRes.ok || !varJson.success) {
          pushToast({
            type: "error",
            title: "Could not save new variant",
            description:
              varJson.error?.details?.[0]?.message ??
              varJson.message ??
              "Check SKU and price.",
          });
          return;
        }
        setAddVarOpen(false);
        setNewVar({
          sku: "",
          weightGrams: 500,
          price: "",
          compareAtPrice: "",
          stock: 0,
          lowStockLimit: 5,
          isActive: true,
        });
      }

      // Persist any edited variant rows so Save Product Details / Publish never discards them
      const snapshotById = new Map(
        savedVariantsSnapshot.filter((v) => v.id).map((v) => [v.id!, v]),
      );
      for (const v of variants) {
        if (!v.id) continue;
        const orig = snapshotById.get(v.id);
        const changed =
          !orig ||
          orig.sku !== v.sku ||
          orig.weightGrams !== v.weightGrams ||
          orig.price !== v.price ||
          orig.compareAtPrice !== v.compareAtPrice ||
          orig.lowStockLimit !== v.lowStockLimit ||
          orig.isActive !== v.isActive;
        if (!changed) continue;

        const varPatchRes = await fetch(
          `/api/v1/admin/products/${productId}/variants/${v.id}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sku: v.sku,
              weightGrams: Number(v.weightGrams),
              price: v.price.trim() === "" ? null : Number(v.price),
              compareAtPrice:
                v.compareAtPrice.trim() === ""
                  ? null
                  : Number(v.compareAtPrice),
              lowStockLimit: Number(v.lowStockLimit),
              isActive: v.isActive,
            }),
          },
        );
        const varPatchJson = await varPatchRes.json();
        if (!varPatchRes.ok || !varPatchJson.success) {
          pushToast({
            type: "error",
            title: `Variant ${v.sku} rejected`,
            description:
              varPatchJson.error?.details?.[0]?.message ??
              varPatchJson.message ??
              "Check price and SKU.",
          });
          return;
        }
      }

      const res = await fetch(`/api/v1/admin/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug,
          categoryId,
          shortDescription: shortDescription || null,
          description,
          ingredients: ingredients || null,
          allergenInfo: allergenInfo || null,
          nutritionInfo: nutritionInfo || null,
          storageInfo: storageInfo || null,
          shelfLife: shelfLife || null,
          originCountry: originCountry || null,
          spiceLevel: Number(spiceLevel) || 0,
          accentColor: accentColor || null,
          status: targetStatus,
          isFeatured,
          isBestSeller,
          isNewArrival,
          metaTitle: metaTitle || null,
          metaDescription: metaDescription || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        pushToast({
          type: "error",
          title: "Save failed",
          description:
            json.error?.details?.[0]?.message ??
            json.message ??
            "Could not update product.",
        });
        return;
      }
      pushToast({
        type: "success",
        title:
          targetStatus === "ACTIVE"
            ? "Product published to storefront"
            : "Product saved",
      });
      await refreshProduct();
    } catch {
      pushToast({ type: "error", title: "Network error saving product" });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitProduct(status);
  };

  // Image handlers
  const handleAddImageUrl = async () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;

    if (mode === "create") {
      setImages((prev) => [
        ...prev,
        {
          url: trimmed,
          alt: newImageAlt.trim(),
          sortOrder: prev.length,
          isPrimary: prev.length === 0,
        },
      ]);
      setNewImageUrl("");
      setNewImageAlt("");
      return;
    }

    if (!productId) return;
    const res = await fetch(`/api/v1/admin/products/${productId}/images`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add",
        url: trimmed,
        alt: newImageAlt.trim() || null,
        isPrimary: images.length === 0,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      pushToast({
        type: "error",
        title: "Invalid image",
        description: json.message ?? "Image URL could not be added.",
      });
      return;
    }
    setNewImageUrl("");
    setNewImageAlt("");
    pushToast({ type: "success", title: "Image added" });
    await refreshProduct();
  };

  const handleUploadFile = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "crunch-and-clove/products");
      const res = await fetch("/api/v1/admin/uploads", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        pushToast({
          type: "error",
          title: "Upload failed",
          description: json.message,
        });
        return;
      }

      if (mode === "create") {
        setImages((prev) => [
          ...prev,
          {
            url: json.data.url,
            alt: name || "Product image",
            sortOrder: prev.length,
            isPrimary: prev.length === 0,
          },
        ]);
      } else if (productId) {
        await fetch(`/api/v1/admin/products/${productId}/images`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "add",
            url: json.data.url,
            alt: name || null,
            isPrimary: images.length === 0,
          }),
        });
        await refreshProduct();
      }
      pushToast({ type: "success", title: "Image uploaded to Cloudinary" });
    } finally {
      setUploading(false);
    }
  };

  const handleSetPrimaryImage = async (idx: number) => {
    if (mode === "create") {
      setImages((prev) =>
        prev.map((img, i) => ({ ...img, isPrimary: i === idx })),
      );
      return;
    }
    const target = images[idx];
    if (!productId || !target?.id) return;
    const res = await fetch(`/api/v1/admin/products/${productId}/images`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update",
        imageId: target.id,
        isPrimary: true,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      pushToast({ type: "error", title: "Update failed", description: json.message });
      return;
    }
    await refreshProduct();
  };

  const handleMoveImage = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= images.length) return;
    const reordered = [...images];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(nextIdx, 0, moved);

    if (mode === "create") {
      setImages(reordered.map((img, i) => ({ ...img, sortOrder: i })));
      return;
    }

    if (!productId) return;
    const orderedIds = reordered.map((i) => i.id).filter(Boolean) as string[];
    const res = await fetch(`/api/v1/admin/products/${productId}/images`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reorder", orderedIds }),
    });
    if (res.ok) await refreshProduct();
  };

  const handleRemoveImage = async (idx: number) => {
    if (mode === "create") {
      setImages((prev) => {
        const next = prev.filter((_, i) => i !== idx);
        if (next.length > 0 && !next.some((i) => i.isPrimary)) {
          next[0].isPrimary = true;
        }
        return next;
      });
      return;
    }
    const target = images[idx];
    if (!productId || !target?.id) return;
    const res = await fetch(`/api/v1/admin/products/${productId}/images`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "remove", imageId: target.id }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      pushToast({
        type: "error",
        title: "Cannot remove image",
        description: json.message,
      });
      return;
    }
    pushToast({ type: "success", title: "Image removed" });
    await refreshProduct();
  };

  // Variant actions in edit mode
  const handleSaveVariantRow = async (v: VariantRow) => {
    if (!productId || !v.id) return;
    const res = await fetch(
      `/api/v1/admin/products/${productId}/variants/${v.id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sku: v.sku,
          weightGrams: Number(v.weightGrams),
          price: v.price.trim() === "" ? null : Number(v.price),
          compareAtPrice:
            v.compareAtPrice.trim() === "" ? null : Number(v.compareAtPrice),
          lowStockLimit: Number(v.lowStockLimit),
          isActive: v.isActive,
        }),
      },
    );
    const json = await res.json();
    if (!res.ok || !json.success) {
      pushToast({
        type: "error",
        title: "Variant update rejected",
        description: json.message ?? "Check price and SKU.",
      });
      return;
    }
    pushToast({ type: "success", title: `Variant ${v.sku} saved` });
    await refreshProduct();
  };

  const handleCreateVariantInEdit = async () => {
    if (!productId) return;
    const res = await fetch(`/api/v1/admin/products/${productId}/variants`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sku: newVar.sku,
        weightGrams: Number(newVar.weightGrams),
        price: newVar.price.trim() === "" ? null : Number(newVar.price),
        compareAtPrice:
          newVar.compareAtPrice.trim() === ""
            ? null
            : Number(newVar.compareAtPrice),
        stock: Number(newVar.stock) || 0,
        lowStockLimit: Number(newVar.lowStockLimit) || 5,
        isActive: newVar.isActive,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      pushToast({
        type: "error",
        title: "Could not add variant",
        description:
          json.error?.details?.[0]?.message ?? json.message ?? "Invalid variant.",
      });
      return;
    }
    pushToast({ type: "success", title: "Variant added" });
    setAddVarOpen(false);
    setNewVar({
      sku: "",
      weightGrams: 500,
      price: "",
      compareAtPrice: "",
      stock: 0,
      lowStockLimit: 5,
      isActive: true,
    });
    await refreshProduct();
  };

  const handleDeleteVariant = async (v: VariantRow) => {
    if (mode === "create") {
      setVariants((prev) => prev.filter((item) => item !== v));
      return;
    }
    if (!productId || !v.id) return;
    const ok = await confirm({
      title: `Delete variant ${v.sku}?`,
      description:
        "Variants with past orders or stock movements cannot be deleted and should be deactivated instead.",
      confirmLabel: "Delete Variant",
      tone: "danger",
    });
    if (!ok) return;

    const res = await fetch(
      `/api/v1/admin/products/${productId}/variants/${v.id}`,
      { method: "DELETE" },
    );
    const json = await res.json();
    if (!res.ok || !json.success) {
      pushToast({
        type: "error",
        title: "Delete blocked",
        description: json.message,
      });
      return;
    }
    pushToast({ type: "success", title: "Variant deleted" });
    await refreshProduct();
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 animate-pulse rounded-xl bg-stone-200" />
        <div className="h-72 animate-pulse rounded-2xl border border-[#E7E2D8] bg-white" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSaveProduct} className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-[#1C1917]"
          >
            <ArrowLeft size={14} /> Back to Products
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#1C1917]">
            {mode === "create" ? "Add New Product" : `Edit: ${name}`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mode === "edit" && status === "ACTIVE" && slug && (
            <Link
              href={`/shop/${slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-[#2E7D32] transition hover:bg-emerald-100"
            >
              <ExternalLink size={14} />
              View on Storefront
            </Link>
          )}

          {status !== "ACTIVE" && (
            <button
              type="button"
              disabled={saving}
              onClick={() => submitProduct("ACTIVE")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2E7D32] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
            >
              <Send size={14} />
              {saving
                ? "Publishing..."
                : mode === "create"
                  ? "Create & Publish"
                  : "Save & Publish"}
            </button>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1C1917] px-5 py-2.5 text-xs font-semibold text-[#D4AF37] transition hover:bg-stone-800 disabled:opacity-50"
          >
            <Save size={15} />
            {saving
              ? "Saving..."
              : mode === "create"
                ? status === "ACTIVE"
                  ? "Create Product"
                  : "Save as Draft"
                : "Save Product Details"}
          </button>
        </div>
      </div>

      {status !== "ACTIVE" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">
                {status === "DRAFT"
                  ? "Draft Product — Hidden from Storefront & Category Pages"
                  : "Archived Product — Hidden from Storefront"}
              </p>
              <p className="mt-0.5 text-[11px] text-amber-800">
                {publishIssues.length === 0
                  ? 'All requirements are met. Click "Save & Publish" to make this product live on the website and in its category.'
                  : `To publish on the storefront: ${publishIssues.join(" ")}`}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Basic Details */}
          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Basic Information
            </h2>
            <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
              <div>
                <label className="block font-medium text-stone-700">
                  Product Name *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setName(val);
                    if (!slugLocked) setSlug(slugifyText(val));
                  }}
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917]"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700">
                  URL Slug *
                </label>
                <input
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugLocked(true);
                    setSlug(slugifyText(e.target.value));
                  }}
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 font-mono text-[#1C1917]"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700">
                  Category *
                </label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-[#1C1917]"
                >
                  <option value="">Select category...</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {!c.isActive ? "(Inactive)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-stone-700">
                  Spice Level (0 = Mild, 3 = Hot)
                </label>
                <select
                  value={spiceLevel}
                  onChange={(e) => setSpiceLevel(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-[#1C1917]"
                >
                  <option value={0}>0 — Mild &amp; Natural</option>
                  <option value={1}>1 — Gentle Warmth</option>
                  <option value={2}>2 — Medium Cracked Pepper</option>
                  <option value={3}>3 — Bold Chilli Heat</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-medium text-stone-700">
                  Short Tagline
                </label>
                <input
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Boldly spiced. Perfectly roasted."
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-medium text-stone-700">
                  Detailed Description *
                </label>
                <textarea
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917]"
                />
              </div>
            </div>
          </section>

          {/* Ingredients & Specifications */}
          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Ingredients, Allergens &amp; Storage
            </h2>
            <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block font-medium text-stone-700">
                  Ingredients
                </label>
                <textarea
                  rows={2}
                  value={ingredients}
                  onChange={(e) => setIngredients(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-medium text-stone-700">
                  Allergen Information
                </label>
                <input
                  value={allergenInfo}
                  onChange={(e) => setAllergenInfo(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-medium text-stone-700">
                  Nutritional Information
                </label>
                <textarea
                  rows={2}
                  value={nutritionInfo}
                  onChange={(e) => setNutritionInfo(e.target.value)}
                  placeholder="Optional nutrition facts per 100g..."
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917]"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700">
                  Storage Instructions
                </label>
                <input
                  value={storageInfo}
                  onChange={(e) => setStorageInfo(e.target.value)}
                  placeholder="Store in a cool, dry place..."
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917]"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700">
                  Shelf Life
                </label>
                <input
                  value={shelfLife}
                  onChange={(e) => setShelfLife(e.target.value)}
                  placeholder="e.g., 6 months"
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917]"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700">
                  Country of Origin
                </label>
                <input
                  value={originCountry}
                  onChange={(e) => setOriginCountry(e.target.value)}
                  placeholder="e.g., India"
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917]"
                />
              </div>

              <div>
                <label className="block font-medium text-stone-700">
                  Accent Color
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="color"
                    value={accentColor || "#D4AF37"}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="h-9 w-11 cursor-pointer rounded-lg border border-stone-200 bg-white p-1"
                  />
                  <input
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 font-mono text-[#1C1917]"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Product Images */}
          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#1C1917]">
                  Product Images
                </h2>
                <p className="text-xs text-stone-500">
                  Add HTTPS URLs, local /images/ paths, or upload via Cloudinary.
                </p>
              </div>
              {cloudinaryReady && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E7E2D8] bg-[#F7F5EF] px-3 py-2 text-xs font-medium text-[#1C1917] hover:border-[#D4AF37]">
                  <Upload size={14} />
                  {uploading ? "Uploading..." : "Upload File"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    disabled={uploading}
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadFile(f);
                    }}
                  />
                </label>
              )}
            </div>

            {!cloudinaryReady && (
              <p className="mt-2 rounded-lg bg-stone-50 px-3 py-2 text-[11px] text-stone-500">
                Cloudinary credentials are not configured; direct Cloudinary uploads are paused while HTTPS URLs and local /images/ assets remain fully enabled.
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <input
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/... or /images/..."
                className="min-w-[220px] flex-1 rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917]"
              />
              <input
                value={newImageAlt}
                onChange={(e) => setNewImageAlt(e.target.value)}
                placeholder="Alt text (optional)"
                className="w-44 rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917]"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#1C1917] px-3.5 py-2 font-medium text-[#1C1917] hover:bg-[#1C1917] hover:text-[#D4AF37]"
              >
                <ImagePlus size={14} /> Add URL
              </button>
            </div>

            {images.length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {images.map((img, idx) => (
                  <div
                    key={img.id ?? `${img.url}-${idx}`}
                    className="flex items-center gap-3 rounded-xl border border-stone-200 p-2.5 text-xs"
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                      <Image
                        src={img.url}
                        alt={img.alt || name || "Preview"}
                        fill
                        unoptimized
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-[11px] text-stone-600">
                        {img.url}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        {img.isPrimary ? (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-[#8B6914]">
                            <Star size={10} fill="currentColor" /> Primary
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetPrimaryImage(idx)}
                            className="text-[11px] font-medium text-stone-500 hover:text-[#1C1917] hover:underline"
                          >
                            Set Primary
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveImage(idx, -1)}
                        aria-label="Move image up"
                        className="rounded p-1 text-stone-400 hover:bg-stone-100 disabled:opacity-30"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => handleMoveImage(idx, 1)}
                        aria-label="Move image down"
                        className="rounded p-1 text-stone-400 hover:bg-stone-100 disabled:opacity-30"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        aria-label="Remove image"
                        className="rounded p-1 text-stone-400 hover:text-red-600"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Variants */}
          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#1C1917]">
                  Pack Size Variants &amp; Pricing
                </h2>
                <p className="text-xs text-stone-500">
                  Active variants require a selling price above ₹0. Draft variants
                  may leave price empty.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (mode === "create") {
                    setVariants((prev) => [
                      ...prev,
                      {
                        sku: "",
                        weightGrams: 500,
                        price: "",
                        compareAtPrice: "",
                        stock: 0,
                        lowStockLimit: 5,
                        isActive: true,
                      },
                    ]);
                  } else {
                    setAddVarOpen((o) => {
                      const next = !o;
                      if (next && !newVar.sku && slug) {
                        const prefix = slug
                          .toUpperCase()
                          .replace(/[^A-Z0-9]+/g, "-")
                          .replace(/^-|-$/g, "")
                          .slice(0, 12);
                        setNewVar((prev) => ({
                          ...prev,
                          sku: `${prefix || "CC"}-${prev.weightGrams}G`,
                        }));
                      }
                      return next;
                    });
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2 text-xs font-medium text-[#1C1917] hover:border-[#D4AF37]"
              >
                <Plus size={14} /> Add Variant
              </button>
            </div>

            {mode === "edit" && addVarOpen && (
              <div className="mt-4 rounded-xl border border-[#D4AF37]/40 bg-[#FFFDF6] p-4 text-xs">
                <p className="font-semibold text-[#1C1917]">New Variant</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-6">
                  <input
                    placeholder="SKU *"
                    value={newVar.sku}
                    onChange={(e) =>
                      setNewVar((p) => ({
                        ...p,
                        sku: e.target.value.toUpperCase(),
                      }))
                    }
                    className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 font-mono"
                  />
                  <input
                    type="number"
                    placeholder="Grams"
                    value={newVar.weightGrams}
                    onChange={(e) =>
                      setNewVar((p) => ({
                        ...p,
                        weightGrams: Number(e.target.value),
                      }))
                    }
                    className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5"
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Price ₹"
                    value={newVar.price}
                    onChange={(e) =>
                      setNewVar((p) => ({ ...p, price: e.target.value }))
                    }
                    className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5"
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder="MRP ₹"
                    value={newVar.compareAtPrice}
                    onChange={(e) =>
                      setNewVar((p) => ({
                        ...p,
                        compareAtPrice: e.target.value,
                      }))
                    }
                    className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="Initial Stock"
                    value={newVar.stock}
                    onChange={(e) =>
                      setNewVar((p) => ({
                        ...p,
                        stock: Number(e.target.value),
                      }))
                    }
                    className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5"
                  />
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={newVar.isActive}
                      onChange={(e) =>
                        setNewVar((p) => ({ ...p, isActive: e.target.checked }))
                      }
                      className="accent-[#1C1917]"
                    />
                    Active
                  </label>
                </div>
                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAddVarOpen(false)}
                    className="rounded-lg border border-stone-200 bg-white px-3 py-1.5"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateVariantInEdit}
                    className="rounded-lg bg-[#1C1917] px-3.5 py-1.5 font-semibold text-[#D4AF37]"
                  >
                    Create Variant
                  </button>
                </div>
              </div>
            )}

            <div className="mt-4 space-y-3">
              {variants.map((v, idx) => (
                <div
                  key={v.id ?? idx}
                  className="grid items-end gap-3 rounded-xl border border-stone-200 p-3 text-xs sm:grid-cols-12"
                >
                  <div className="sm:col-span-3">
                    <label className="block text-[10px] font-medium text-stone-500">
                      SKU *
                    </label>
                    <input
                      required={
                        mode === "edit" ||
                        status === "ACTIVE" ||
                        variants.length > 1 ||
                        v.price.trim() !== ""
                      }
                      value={v.sku}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, sku: e.target.value.toUpperCase() }
                              : row,
                          ),
                        )
                      }
                      placeholder="CC-NEW-200G"
                      className="mt-1 w-full rounded-lg border border-stone-200 px-2.5 py-1.5 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-medium text-stone-500">
                      Weight (g)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={v.weightGrams}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, weightGrams: Number(e.target.value) }
                              : row,
                          ),
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-stone-200 px-2.5 py-1.5 tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-medium text-stone-500">
                      Price ₹
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      placeholder="Unset"
                      value={v.price}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, price: e.target.value } : row,
                          ),
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-stone-200 px-2.5 py-1.5 tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-medium text-stone-500">
                      MRP ₹
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      placeholder="Optional"
                      value={v.compareAtPrice}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, compareAtPrice: e.target.value }
                              : row,
                          ),
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-stone-200 px-2.5 py-1.5 tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <label className="block text-[10px] font-medium text-stone-500">
                      Stock
                    </label>
                    {mode === "create" ? (
                      <input
                        type="number"
                        min={0}
                        value={v.stock}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, stock: Number(e.target.value) }
                                : row,
                            ),
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-stone-200 px-2 py-1.5 tabular-nums"
                      />
                    ) : (
                      <Link
                        href={`/admin/inventory?q=${encodeURIComponent(v.sku)}`}
                        className="mt-1 block rounded-lg border border-stone-100 bg-stone-50 px-2 py-1.5 text-center font-semibold tabular-nums text-[#1C1917] hover:border-[#D4AF37]"
                        title="Adjust stock in Inventory"
                      >
                        {v.stock}
                      </Link>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:col-span-2">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={v.isActive}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, isActive: e.target.checked }
                                : row,
                            ),
                          )
                        }
                        className="accent-[#1C1917]"
                      />
                      Active
                    </label>
                    <div className="flex items-center gap-1">
                      {mode === "edit" && v.id && (
                        <button
                          type="button"
                          onClick={() => handleSaveVariantRow(v)}
                          className="rounded-lg bg-[#1C1917] px-2.5 py-1 text-[11px] font-semibold text-[#D4AF37]"
                        >
                          Save
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteVariant(v)}
                        aria-label={`Remove ${v.sku || "variant"}`}
                        className="rounded-lg p-1 text-stone-400 hover:text-red-600"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar Column */}
        <div className="space-y-6 lg:col-span-4">
          {/* Publishing & Readiness */}
          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6 text-xs">
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Visibility &amp; Publishing
            </h2>

            <div className="mt-4">
              <label className="block font-medium text-stone-700">
                Product Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as ProductStatusValue)
                }
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-[#1C1917]"
              >
                <option value="DRAFT">Draft (Private)</option>
                <option value="ACTIVE">Active (Published)</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>

            {/* Publish Readiness Checklist */}
            <div
              className={`mt-4 rounded-xl border p-3.5 ${
                publishIssues.length === 0
                  ? "border-emerald-200 bg-emerald-50/60"
                  : "border-amber-200 bg-amber-50/60"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {publishIssues.length === 0 ? (
                  <>
                    <CheckCircle2 size={15} className="text-[#2E7D32]" />
                    <span className="text-[#2E7D32]">Ready to Publish</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle size={15} className="text-amber-700" />
                    <span className="text-amber-900">
                      Publish Checklist ({publishIssues.length} needed)
                    </span>
                  </>
                )}
              </div>
              {publishIssues.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] text-amber-800">
                  {publishIssues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-5 space-y-2.5 border-t border-stone-100 pt-4">
              <label className="flex items-center gap-2 text-stone-700">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[#1C1917]"
                />
                Featured in Homepage Showcase
              </label>
              <label className="flex items-center gap-2 text-stone-700">
                <input
                  type="checkbox"
                  checked={isBestSeller}
                  onChange={(e) => setIsBestSeller(e.target.checked)}
                  className="h-4 w-4 accent-[#1C1917]"
                />
                Mark as Bestseller
              </label>
              <label className="flex items-center gap-2 text-stone-700">
                <input
                  type="checkbox"
                  checked={isNewArrival}
                  onChange={(e) => setIsNewArrival(e.target.checked)}
                  className="h-4 w-4 accent-[#1C1917]"
                />
                Mark as New Arrival
              </label>
            </div>
          </section>

          {/* SEO */}
          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6 text-xs">
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Search Engine Listing (SEO)
            </h2>
            <div className="mt-4 space-y-4">
              <div>
                <label className="block font-medium text-stone-700">
                  Meta Title
                </label>
                <input
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="Optional SEO title..."
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917]"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700">
                  Meta Description
                </label>
                <textarea
                  rows={3}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Optional search result summary..."
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917]"
                />
              </div>
            </div>
          </section>
        </div>
      </div>
    </form>
  );
}

