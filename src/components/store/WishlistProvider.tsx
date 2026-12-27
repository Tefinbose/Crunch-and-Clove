"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useCart } from "@/components/store/CartProvider";
import type { WishlistItemDTO } from "@/lib/services/wishlist.service";

type WishlistContextValue = {
  items: WishlistItemDTO[];
  loading: boolean;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<void>;
  removeWishlistItem: (itemOrProductId: string) => Promise<void>;
  refreshWishlist: () => Promise<void>;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { authenticated } = useCart();
  const [items, setItems] = useState<WishlistItemDTO[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshWishlist = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/wishlist", { cache: "no-store" });
      if (!res.ok) {
        setItems([]);
        return;
      }
      const json = await res.json();
      if (json?.success) {
        setItems(json.data.items ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    fetch("/api/v1/wishlist", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.success) {
          setItems(json.data.items ?? []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authenticated]);

  const effectiveItems = useMemo(
    () => (authenticated ? items : []),
    [authenticated, items],
  );

  const wishlistIds = useMemo(
    () => new Set(effectiveItems.map((i) => i.productId)),
    [effectiveItems],
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.has(productId),
    [wishlistIds],
  );

  const removeWishlistItem = useCallback(async (itemOrProductId: string) => {
    const res = await fetch(`/api/v1/wishlist/items/${itemOrProductId}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (res.ok && json.success) {
      setItems(json.data.items ?? []);
    }
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!authenticated) {
        const currentPath =
          typeof window !== "undefined" ? window.location.pathname : "";
        const nextUrl = currentPath
          ? `&next=${encodeURIComponent(currentPath)}`
          : "";
        router.push(`/account?tab=wishlist${nextUrl}`);
        return;
      }

      if (wishlistIds.has(productId)) {
        await removeWishlistItem(productId);
        return;
      }

      const res = await fetch("/api/v1/wishlist/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setItems(json.data.items ?? []);
      }
    },
    [authenticated, router, wishlistIds, removeWishlistItem],
  );

  const value = useMemo(
    () => ({
      items: effectiveItems,
      loading,
      isWishlisted,
      toggleWishlist,
      removeWishlistItem,
      refreshWishlist,
    }),
    [
      effectiveItems,
      loading,
      isWishlisted,
      toggleWishlist,
      removeWishlistItem,
      refreshWishlist,
    ],
  );

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    return {
      items: [],
      loading: false,
      isWishlisted: () => false,
      toggleWishlist: async () => {},
      removeWishlistItem: async () => {},
      refreshWishlist: async () => {},
    };
  }
  return ctx;
}
