"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type CartItem = {
  id?: string;
  variantId?: string;
  slug: string;
  sku: string;
  name: string;
  weightLabel: string;
  image: string;
  price: number | null;
  compareAtPrice?: number | null;
  quantity: number;
  stock?: number;
  isAvailable?: boolean;
  unavailableReason?: string | null;
};

type AuthUserSummary = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: "CUSTOMER" | "ADMIN";
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  hasUnavailable: boolean;
  warnings: string[];
  authenticated: boolean;
  user: AuthUserSummary | null;
  loading: boolean;
  addItem: (
    item: Omit<CartItem, "quantity">,
    qty?: number,
  ) => Promise<{ ok: boolean; error?: string }>;
  updateQuantity: (
    skuOrId: string,
    quantity: number,
  ) => Promise<{ ok: boolean; error?: string }>;
  removeItem: (skuOrId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  syncWithAuth: () => Promise<void>;
};

const STORAGE_KEY = "crunch-and-clove-cart-v1";

const CartContext = createContext<CartContextValue | null>(null);

function readLocalGuestCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i) => i && typeof i.sku === "string" && Number(i.quantity) > 0,
    );
  } catch {
    return [];
  }
}

function writeLocalGuestCart(items: CartItem[]) {
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }
  } catch {
    // Ignore storage quota/access failures
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [hasUnavailable, setHasUnavailable] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const applyServerCart = useCallback(
    (cartPayload: {
      items?: CartItem[];
      hasUnavailable?: boolean;
      warnings?: string[];
    }) => {
      setItems(cartPayload.items ?? []);
      setHasUnavailable(Boolean(cartPayload.hasUnavailable));
      setWarnings(cartPayload.warnings ?? []);
    },
    [],
  );

  const validateAndSetGuestCart = useCallback(
    async (guestItems: CartItem[]) => {
      writeLocalGuestCart(guestItems);
      if (guestItems.length === 0) {
        setItems([]);
        setHasUnavailable(false);
        setWarnings([]);
        return;
      }
      try {
        const res = await fetch("/api/v1/cart/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: guestItems.map((i) => ({
              sku: i.sku,
              quantity: i.quantity,
            })),
          }),
        });
        const json = await res.json();
        if (res.ok && json.success && json.data?.cart) {
          applyServerCart(json.data.cart);
          return;
        }
      } catch {
        // Fallback to local snapshot if validation request temporarily fails
      }
      setItems(guestItems);
    },
    [applyServerCart],
  );

  const syncWithAuth = useCallback(async () => {
    try {
      const meRes = await fetch("/api/v1/auth/me", { cache: "no-store" });
      const meJson = meRes.ok ? await meRes.json() : null;
      const currentUser = meJson?.data?.user ?? null;

      if (currentUser) {
        setAuthenticated(true);
        setUser(currentUser);

        const guestItems = readLocalGuestCart();
        if (guestItems.length > 0) {
          const mergeRes = await fetch("/api/v1/cart/merge", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              items: guestItems.map((i) => ({
                sku: i.sku,
                quantity: i.quantity,
              })),
            }),
          });
          const mergeJson = await mergeRes.json();
          if (mergeRes.ok && mergeJson.success && mergeJson.data?.cart) {
            writeLocalGuestCart([]);
            applyServerCart(mergeJson.data.cart);
            return;
          }
        }

        const cartRes = await fetch("/api/v1/cart", { cache: "no-store" });
        const cartJson = await cartRes.json();
        if (cartRes.ok && cartJson.success && cartJson.data?.cart) {
          applyServerCart(cartJson.data.cart);
        }
      } else {
        setAuthenticated(false);
        setUser(null);
        const guestItems = readLocalGuestCart();
        await validateAndSetGuestCart(guestItems);
      }
    } catch {
      const guestItems = readLocalGuestCart();
      setItems(guestItems);
    } finally {
      setLoading(false);
    }
  }, [applyServerCart, validateAndSetGuestCart]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const meRes = await fetch("/api/v1/auth/me", { cache: "no-store" });
        const meJson = meRes.ok ? await meRes.json() : null;
        if (!active) return;

        const currentUser = meJson?.data?.user ?? null;
        if (currentUser) {
          setAuthenticated(true);
          setUser(currentUser);

          const guestItems = readLocalGuestCart();
          if (guestItems.length > 0) {
            const mergeRes = await fetch("/api/v1/cart/merge", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                items: guestItems.map((i) => ({
                  sku: i.sku,
                  quantity: i.quantity,
                })),
              }),
            });
            const mergeJson = await mergeRes.json();
            if (active && mergeRes.ok && mergeJson.success && mergeJson.data?.cart) {
              writeLocalGuestCart([]);
              applyServerCart(mergeJson.data.cart);
              return;
            }
          }

          const cartRes = await fetch("/api/v1/cart", { cache: "no-store" });
          const cartJson = await cartRes.json();
          if (active && cartRes.ok && cartJson.success && cartJson.data?.cart) {
            applyServerCart(cartJson.data.cart);
          }
        } else {
          setAuthenticated(false);
          setUser(null);
          const guestItems = readLocalGuestCart();
          if (active) await validateAndSetGuestCart(guestItems);
        }
      } catch {
        if (active) setItems(readLocalGuestCart());
      } finally {
        if (active) setLoading(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [applyServerCart, validateAndSetGuestCart]);

  const addItem = useCallback(
    async (
      item: Omit<CartItem, "quantity">,
      qty = 1,
    ): Promise<{ ok: boolean; error?: string }> => {
      if (authenticated) {
        try {
          const res = await fetch("/api/v1/cart/items", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sku: item.sku, quantity: qty }),
          });
          const json = await res.json();
          if (!res.ok || !json.success) {
            return { ok: false, error: json.message ?? "Could not add item" };
          }
          applyServerCart(json.data.cart);
          return { ok: true };
        } catch {
          return { ok: false, error: "Network error adding item" };
        }
      }

      const currentGuest = readLocalGuestCart();
      const existing = currentGuest.find((i) => i.sku === item.sku);
      const next = existing
        ? currentGuest.map((i) =>
            i.sku === item.sku ? { ...i, quantity: i.quantity + qty } : i,
          )
        : [...currentGuest, { ...item, quantity: qty }];
      await validateAndSetGuestCart(next);
      return { ok: true };
    },
    [authenticated, applyServerCart, validateAndSetGuestCart],
  );

  const updateQuantity = useCallback(
    async (
      skuOrId: string,
      quantity: number,
    ): Promise<{ ok: boolean; error?: string }> => {
      if (authenticated) {
        const target = items.find(
          (i) => i.id === skuOrId || i.sku === skuOrId || i.variantId === skuOrId,
        );
        const itemKey = target?.id ?? skuOrId;
        try {
          const res = await fetch(`/api/v1/cart/items/${itemKey}`, {
            method: quantity <= 0 ? "DELETE" : "PATCH",
            headers: { "Content-Type": "application/json" },
            body: quantity <= 0 ? undefined : JSON.stringify({ quantity }),
          });
          const json = await res.json();
          if (!res.ok || !json.success) {
            return { ok: false, error: json.message ?? "Update failed" };
          }
          applyServerCart(json.data.cart);
          return { ok: true };
        } catch {
          return { ok: false, error: "Network error updating cart" };
        }
      }

      const next =
        quantity <= 0
          ? items.filter((i) => i.sku !== skuOrId && i.id !== skuOrId)
          : items.map((i) =>
              i.sku === skuOrId || i.id === skuOrId ? { ...i, quantity } : i,
            );
      await validateAndSetGuestCart(next);
      return { ok: true };
    },
    [authenticated, items, applyServerCart, validateAndSetGuestCart],
  );

  const removeItem = useCallback(
    async (skuOrId: string) => {
      if (authenticated) {
        const target = items.find(
          (i) => i.id === skuOrId || i.sku === skuOrId || i.variantId === skuOrId,
        );
        const itemKey = target?.id ?? skuOrId;
        const res = await fetch(`/api/v1/cart/items/${itemKey}`, {
          method: "DELETE",
        });
        const json = await res.json();
        if (res.ok && json.success) {
          applyServerCart(json.data.cart);
        }
        return;
      }

      const next = items.filter((i) => i.sku !== skuOrId && i.id !== skuOrId);
      await validateAndSetGuestCart(next);
    },
    [authenticated, items, applyServerCart, validateAndSetGuestCart],
  );

  const clearCart = useCallback(async () => {
    writeLocalGuestCart([]);
    if (authenticated) {
      const res = await fetch("/api/v1/cart", { method: "DELETE" });
      const json = await res.json();
      if (res.ok && json.success) {
        applyServerCart(json.data.cart);
        return;
      }
    }
    setItems([]);
    setWarnings([]);
    setHasUnavailable(false);
  }, [authenticated, applyServerCart]);

  const count = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const subtotal = useMemo(
    () =>
      items.reduce((sum, item) => {
        if (item.isAvailable === false || item.price === null) return sum;
        return sum + item.price * item.quantity;
      }, 0),
    [items],
  );

  const value = useMemo(
    () => ({
      items,
      count,
      subtotal,
      hasUnavailable,
      warnings,
      authenticated,
      user,
      loading,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      syncWithAuth,
    }),
    [
      items,
      count,
      subtotal,
      hasUnavailable,
      warnings,
      authenticated,
      user,
      loading,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      syncWithAuth,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    return {
      items: [],
      count: 0,
      subtotal: 0,
      hasUnavailable: false,
      warnings: [],
      authenticated: false,
      user: null,
      loading: false,
      addItem: async () => ({ ok: false }),
      updateQuantity: async () => ({ ok: false }),
      removeItem: async () => {},
      clearCart: async () => {},
      syncWithAuth: async () => {},
    };
  }
  return ctx;
}
