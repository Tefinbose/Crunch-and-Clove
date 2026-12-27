"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Edit3,
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { useCart } from "@/components/store/CartProvider";
import { useWishlist } from "@/components/store/WishlistProvider";

type CustomerProfile = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: "CUSTOMER" | "ADMIN";
  createdAt: string;
};

type SavedAddress = {
  id: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
};

type CustomerOrderSummary = {
  id: string;
  orderNumber: string;
  status: string;
  fulfillmentStatus: string;
  total: number;
  createdAt: string;
  items: {
    id: string;
    productName: string;
    weightGrams: number;
    quantity: number;
    totalPrice: number;
  }[];
};

type AddressFormState = {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
};

const EMPTY_ADDR: AddressFormState = {
  fullName: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  landmark: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
  isDefault: false,
};

export default function AccountClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { authenticated, syncWithAuth, addItem } = useCart();
  const { items: wishlistItems, removeWishlistItem, refreshWishlist } =
    useWishlist();

  const initialTab = searchParams.get("tab");
  const nextPath = searchParams.get("next");

  const [tab, setTab] = useState<"profile" | "addresses" | "wishlist" | "orders">(
    initialTab === "addresses" ||
      initialTab === "wishlist" ||
      initialTab === "orders"
      ? initialTab
      : "profile",
  );

  // Guest auth form states
  const [authMode, setAuthMode] = useState<"signin" | "register">("signin");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Authenticated portal states
  const [portalLoading, setPortalLoading] = useState(true);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [orders, setOrders] = useState<CustomerOrderSummary[]>([]);

  // Profile edit & password forms
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Address modal/form
  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState<string | null>(null);
  const [addrForm, setAddrForm] = useState<AddressFormState>(EMPTY_ADDR);
  const [addrSaving, setAddrSaving] = useState(false);
  const [addrError, setAddrError] = useState<string | null>(null);

  const loadAccountData = useCallback(async () => {
    const res = await fetch("/api/v1/customer/profile", { cache: "no-store" });
    if (!res.ok) {
      setProfile(null);
      return;
    }
    const profJson = await res.json();
    const prof = profJson?.data?.profile as CustomerProfile | undefined;
    if (!prof) {
      setProfile(null);
      return;
    }
    setProfile(prof);
    setEditName(prof.name ?? "");
    setEditPhone(prof.phone ?? "");

    const [addrRes, orderRes] = await Promise.all([
      fetch("/api/v1/customer/addresses", { cache: "no-store" }),
      fetch("/api/v1/customer/orders", { cache: "no-store" }),
    ]);
    if (addrRes.ok) {
      const addrJson = await addrRes.json();
      setAddresses(addrJson.data?.addresses ?? []);
    }
    if (orderRes.ok) {
      const orderJson = await orderRes.json();
      setOrders(orderJson.data?.orders ?? []);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/customer/profile", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(async (profJson) => {
        if (!active) return;
        const prof = profJson?.data?.profile as CustomerProfile | undefined;
        if (!prof) {
          setProfile(null);
          return;
        }
        setProfile(prof);
        setEditName(prof.name ?? "");
        setEditPhone(prof.phone ?? "");

        const [addrRes, orderRes] = await Promise.all([
          fetch("/api/v1/customer/addresses", { cache: "no-store" }),
          fetch("/api/v1/customer/orders", { cache: "no-store" }),
        ]);
        if (!active) return;
        if (addrRes.ok) {
          const addrJson = await addrRes.json();
          setAddresses(addrJson.data?.addresses ?? []);
        }
        if (orderRes.ok) {
          const orderJson = await orderRes.json();
          setOrders(orderJson.data?.orders ?? []);
        }
      })
      .finally(() => {
        if (active) setPortalLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authenticated]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    setAuthError(null);

    try {
      const endpoint =
        authMode === "signin"
          ? "/api/v1/auth/login"
          : "/api/v1/auth/register";
      const payload =
        authMode === "signin"
          ? { email: authEmail, password: authPassword, portal: "customer" }
          : {
              name: authName,
              email: authEmail,
              phone: authPhone,
              password: authPassword,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setAuthError(
          json.error?.details?.[0]?.message ??
            json.message ??
            "Authentication failed. Please check your credentials.",
        );
        return;
      }

      await syncWithAuth();
      await refreshWishlist();
      await loadAccountData();

      if (nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")) {
        router.push(nextPath);
      }
    } catch {
      setAuthError("Network error. Please try again.");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    setProfile(null);
    setAddresses([]);
    setOrders([]);
    await syncWithAuth();
    router.refresh();
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    try {
      const res = await fetch("/api/v1/customer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          phone: editPhone || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setProfileMsg({
          type: "err",
          text:
            json.error?.details?.[0]?.message ??
            json.message ??
            "Update failed.",
        });
        return;
      }
      setProfile((prev) =>
        prev ? { ...prev, ...json.data.profile } : json.data.profile,
      );
      await syncWithAuth();
      setProfileMsg({ type: "ok", text: "Profile updated successfully." });
    } catch {
      setProfileMsg({ type: "err", text: "Network error." });
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwSaving(true);
    setPwMsg(null);
    try {
      const res = await fetch("/api/v1/customer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "password",
          currentPassword,
          newPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setPwMsg({
          type: "err",
          text:
            json.error?.details?.[0]?.message ??
            json.message ??
            "Could not update password.",
        });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setPwMsg({ type: "ok", text: "Password changed successfully." });
    } catch {
      setPwMsg({ type: "err", text: "Network error." });
    } finally {
      setPwSaving(false);
    }
  };

  const openNewAddress = () => {
    setEditingAddrId(null);
    setAddrError(null);
    setAddrForm({
      ...EMPTY_ADDR,
      fullName: profile?.name ?? "",
      phone: profile?.phone ?? "",
      isDefault: addresses.length === 0,
    });
    setAddrModalOpen(true);
  };

  const openEditAddress = (addr: SavedAddress) => {
    setEditingAddrId(addr.id);
    setAddrError(null);
    setAddrForm({
      fullName: addr.fullName,
      phone: addr.phone,
      addressLine1: addr.addressLine1,
      addressLine2: addr.addressLine2 ?? "",
      landmark: addr.landmark ?? "",
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      country: addr.country,
      isDefault: addr.isDefault,
    });
    setAddrModalOpen(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrSaving(true);
    setAddrError(null);
    try {
      const url = editingAddrId
        ? `/api/v1/customer/addresses/${editingAddrId}`
        : "/api/v1/customer/addresses";
      const res = await fetch(url, {
        method: editingAddrId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addrForm),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setAddrError(
          json.error?.details?.[0]?.message ??
            json.message ??
            "Failed to save address.",
        );
        return;
      }
      setAddrModalOpen(false);
      await loadAccountData();
    } catch {
      setAddrError("Network error saving address.");
    } finally {
      setAddrSaving(false);
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    const res = await fetch(`/api/v1/customer/addresses/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    if (res.ok) await loadAccountData();
  };

  const handleDeleteAddress = async (id: string) => {
    const res = await fetch(`/api/v1/customer/addresses/${id}`, {
      method: "DELETE",
    });
    if (res.ok) await loadAccountData();
  };

  if (portalLoading) {
    return (
      <section className="min-h-[75vh] bg-[#0B0B0B] px-5 py-16 text-white sm:px-8 lg:px-16">
        <div className="mx-auto max-w-[1100px] space-y-6">
          <div className="h-12 w-64 animate-pulse rounded-2xl bg-white/10" />
          <div className="h-64 animate-pulse rounded-3xl bg-white/5" />
        </div>
      </section>
    );
  }

  // Unauthenticated view: Sign In & Registration
  if (!profile) {
    return (
      <section className="bg-[#0B0B0B] px-5 py-14 text-white sm:px-8 lg:flex lg:min-h-[calc(100svh-74px)] lg:items-center lg:px-16 lg:py-10">
        <div className="mx-auto grid w-full max-w-[1100px] items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="flex items-center gap-3 text-[11px] uppercase tracking-[4px] text-[#D4AF37]">
              <span className="h-px w-8 bg-[#D4AF37]" />
              Member Access
            </p>
            <h1 className="mt-4 font-heading text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Your Crunch &amp; Clove{" "}
              <span className="text-[#D4AF37]">Account</span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-7 text-white/60">
              Sign in to manage delivery addresses, keep your shopping bag and
              wishlist synchronized across devices, and track orders from Elite
              Bazaar.
            </p>

            <div className="mt-8 border-t border-white/10 pt-6 text-xs leading-6 text-white/45">
              <p>
                Prefer browsing first? Your guest bag merges automatically when
                you sign in.
              </p>
              <div className="mt-4 flex gap-5">
                <Link href="/shop" className="text-[#D4AF37] hover:underline">
                  Shop Collection
                </Link>
                <Link href="/cart" className="text-[#D4AF37] hover:underline">
                  View Bag
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-[#D4AF37]/25 bg-white/[0.03] p-7 backdrop-blur sm:p-9">
              <div className="flex gap-2 rounded-full border border-white/10 bg-black/40 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signin");
                    setAuthError(null);
                  }}
                  className={`flex-1 rounded-full py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                    authMode === "signin"
                      ? "bg-[#D4AF37] text-black"
                      : "text-white/65 hover:text-white"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("register");
                    setAuthError(null);
                  }}
                  className={`flex-1 rounded-full py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                    authMode === "register"
                      ? "bg-[#D4AF37] text-black"
                      : "text-white/65 hover:text-white"
                  }`}
                >
                  Create Account
                </button>
              </div>

              {authError && (
                <div className="mt-5 rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-xs text-red-200">
                  {authError}
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
                {authMode === "register" && (
                  <>
                    <div>
                      <label
                        htmlFor="account-name"
                        className="block text-[11px] uppercase tracking-[2px] text-white/60"
                      >
                        Full Name *
                      </label>
                      <input
                        id="account-name"
                        type="text"
                        required
                        minLength={2}
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        placeholder="Your full name"
                        className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="account-phone"
                        className="block text-[11px] uppercase tracking-[2px] text-white/60"
                      >
                        Phone Number (optional)
                      </label>
                      <input
                        id="account-phone"
                        type="tel"
                        value={authPhone}
                        onChange={(e) => setAuthPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="account-email"
                    className="block text-[11px] uppercase tracking-[2px] text-white/60"
                  >
                    Email Address *
                  </label>
                  <input
                    id="account-email"
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="account-password"
                    className="block text-[11px] uppercase tracking-[2px] text-white/60"
                  >
                    Password *
                  </label>
                  <input
                    id="account-password"
                    type="password"
                    required
                    minLength={authMode === "register" ? 8 : 1}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder={
                      authMode === "register"
                        ? "Minimum 8 characters"
                        : "Enter your password"
                    }
                    className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] py-3.5 text-xs font-semibold uppercase tracking-[2px] text-black transition hover:shadow-[0_12px_30px_-8px_rgba(212,175,55,0.9)] disabled:opacity-50"
                >
                  {authSubmitting
                    ? "Please wait..."
                    : authMode === "signin"
                      ? "Sign In"
                      : "Create Account"}
                  <ArrowRight size={14} />
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Authenticated Account Portal
  return (
    <section className="min-h-[80vh] bg-[#0B0B0B] px-5 py-12 text-white sm:px-8 lg:px-16 lg:py-16">
      <div className="mx-auto max-w-[1200px]">
        {/* Header Bar */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-[11px] uppercase tracking-[4px] text-[#D4AF37]">
              Member Portal
            </p>
            <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              Welcome, {profile.name ?? profile.email}
            </h1>
            <p className="mt-1 text-xs text-white/50">
              {profile.email} · Member since{" "}
              {new Date(profile.createdAt).toLocaleDateString()}
            </p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-white/80 transition hover:border-[#D4AF37] hover:text-[#D4AF37]"
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {(
            [
              { key: "profile", label: "Profile", icon: UserRound },
              {
                key: "addresses",
                label: `Addresses (${addresses.length})`,
                icon: MapPin,
              },
              {
                key: "wishlist",
                label: `Wishlist (${wishlistItems.length})`,
                icon: Heart,
              },
              {
                key: "orders",
                label: `Orders (${orders.length})`,
                icon: Package,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-wider transition ${
                  active
                    ? "border-[#D4AF37] bg-[#D4AF37] text-black"
                    : "border-white/15 bg-white/[0.03] text-white/75 hover:border-[#D4AF37]/60"
                }`}
              >
                <Icon size={14} /> {item.label}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="mt-8">
          {tab === "profile" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <form
                onSubmit={handleProfileSave}
                className="rounded-3xl border border-white/10 bg-white/[0.03] p-6"
              >
                <h2 className="font-heading text-xl font-semibold text-[#D4AF37]">
                  Personal Information
                </h2>
                <div className="mt-5 space-y-4 text-xs">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[2px] text-white/55">
                      Email Address
                    </label>
                    <input
                      type="email"
                      disabled
                      value={profile.email ?? ""}
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/[0.02] px-4 py-2.5 text-white/50"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[2px] text-white/55">
                      Full Name *
                    </label>
                    <input
                      required
                      minLength={2}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[2px] text-white/55">
                      Phone Number
                    </label>
                    <input
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>
                {profileMsg && (
                  <p
                    className={`mt-3 text-xs ${
                      profileMsg.type === "ok"
                        ? "text-emerald-400"
                        : "text-red-400"
                    }`}
                  >
                    {profileMsg.text}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="mt-5 rounded-full bg-[#D4AF37] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-black transition hover:bg-[#F7E39A] disabled:opacity-50"
                >
                  {profileSaving ? "Saving..." : "Save Profile"}
                </button>
              </form>

              <form
                onSubmit={handlePasswordChange}
                className="rounded-3xl border border-white/10 bg-white/[0.03] p-6"
              >
                <h2 className="font-heading text-xl font-semibold text-[#D4AF37]">
                  Update Password
                </h2>
                <div className="mt-5 space-y-4 text-xs">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[2px] text-white/55">
                      Current Password *
                    </label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[2px] text-white/55">
                      New Password (min 8 chars) *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>
                {pwMsg && (
                  <p
                    className={`mt-3 text-xs ${
                      pwMsg.type === "ok" ? "text-emerald-400" : "text-red-400"
                    }`}
                  >
                    {pwMsg.text}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="mt-5 rounded-full border border-[#D4AF37]/50 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] transition hover:bg-[#D4AF37] hover:text-black disabled:opacity-50"
                >
                  {pwSaving ? "Updating..." : "Change Password"}
                </button>
              </form>
            </div>
          )}

          {tab === "addresses" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl font-semibold text-white">
                  Saved Delivery Addresses
                </h2>
                <button
                  type="button"
                  onClick={openNewAddress}
                  className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-black hover:bg-[#F7E39A]"
                >
                  <Plus size={14} /> Add Address
                </button>
              </div>

              {addresses.length === 0 ? (
                <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-10 text-center text-sm text-white/55">
                  No delivery addresses saved yet. Add one for faster checkout.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className={`rounded-3xl border p-5 text-xs ${
                        addr.isDefault
                          ? "border-[#D4AF37]/50 bg-[#D4AF37]/[0.05]"
                          : "border-white/10 bg-white/[0.03]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {addr.fullName}
                          </p>
                          <p className="mt-0.5 text-white/60">{addr.phone}</p>
                        </div>
                        {addr.isDefault && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[10px] font-semibold text-black">
                            <CheckCircle2 size={10} /> Default
                          </span>
                        )}
                      </div>
                      <p className="mt-3 leading-5 text-white/75">
                        {addr.addressLine1}
                        {addr.addressLine2 ? `, ${addr.addressLine2}` : ""}
                        {addr.landmark ? ` (${addr.landmark})` : ""}
                      </p>
                      <p className="text-white/75">
                        {addr.city}, {addr.state} — {addr.postalCode},{" "}
                        {addr.country}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/10 pt-3">
                        {!addr.isDefault && (
                          <button
                            type="button"
                            onClick={() => handleSetDefaultAddress(addr.id)}
                            className="text-[11px] font-medium text-[#D4AF37] hover:underline"
                          >
                            Set Default
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditAddress(addr)}
                          className="inline-flex items-center gap-1 text-[11px] text-white/70 hover:text-white"
                        >
                          <Edit3 size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="inline-flex items-center gap-1 text-[11px] text-red-400 hover:text-red-300"
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "wishlist" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl font-semibold text-white">
                  Saved Wishlist
                </h2>
                <Link
                  href="/account/wishlist"
                  className="text-xs font-medium text-[#D4AF37] hover:underline"
                >
                  Open Full Wishlist Page &rarr;
                </Link>
              </div>
              {wishlistItems.length === 0 ? (
                <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-10 text-center text-sm text-white/55">
                  No products saved yet. Tap the heart icon on any product in the
                  shop to save it here.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {wishlistItems.map((w) => {
                    const v = w.product.defaultVariant;
                    return (
                      <div
                        key={w.id}
                        className="flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]"
                      >
                        <Link
                          href={`/shop/${w.product.slug}`}
                          className="relative aspect-[4/3] bg-black"
                        >
                          <Image
                            src={w.product.primaryImage}
                            alt={w.product.name}
                            fill
                            sizes="(min-width: 1024px) 33vw, 50vw"
                            className="object-cover"
                          />
                        </Link>
                        <div className="flex flex-1 flex-col p-4 text-xs">
                          <Link
                            href={`/shop/${w.product.slug}`}
                            className="font-heading text-lg font-semibold text-white hover:text-[#D4AF37]"
                          >
                            {w.product.name}
                          </Link>
                          <p className="mt-1 tabular-nums text-[#D4AF37]">
                            {w.product.startingPrice !== null
                              ? `From ₹${w.product.startingPrice}`
                              : "Unavailable"}
                          </p>
                          <div className="mt-auto flex items-center gap-2 pt-4">
                            <button
                              type="button"
                              disabled={!v || !v.isPurchasable}
                              onClick={async () => {
                                if (!v || !v.isPurchasable) return;
                                await addItem({
                                  slug: w.product.slug,
                                  sku: v.sku,
                                  name: w.product.name,
                                  weightLabel: v.weightLabel,
                                  image: w.product.primaryImage,
                                  price: v.price,
                                });
                              }}
                              className="flex-1 rounded-full bg-[#D4AF37] py-2 font-semibold text-black disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/40"
                            >
                              {v?.isPurchasable ? "Add to Bag" : "Unavailable"}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeWishlistItem(w.id)}
                              aria-label="Remove from wishlist"
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-white/60 hover:text-red-400"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === "orders" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl font-semibold text-white">
                  Order History
                </h2>
                <Link
                  href="/account/orders"
                  className="text-xs font-medium text-[#D4AF37] hover:underline"
                >
                  Open Full Orders Page &rarr;
                </Link>
              </div>
              {orders.length === 0 ? (
                <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-10 text-center">
                  <ShoppingBag size={28} className="mx-auto text-white/30" />
                  <p className="mt-3 text-sm text-white/65">
                    You have not placed any orders yet.
                  </p>
                  <Link
                    href="/shop"
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-black"
                  >
                    Browse Cashews
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          href={`/account/orders/${order.id}`}
                          className="font-mono font-semibold text-[#D4AF37] hover:underline"
                        >
                          {order.orderNumber}
                        </Link>
                        <span className="text-white/60">
                          {new Date(order.createdAt).toLocaleDateString()} ·{" "}
                          {order.status}
                        </span>
                        <span className="font-semibold tabular-nums text-white">
                          ₹{order.total}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Address Modal */}
      {addrModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#D4AF37]/30 bg-[#141210] p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="font-heading text-xl font-semibold text-[#D4AF37]">
                {editingAddrId ? "Edit Address" : "Add Delivery Address"}
              </h3>
              <button
                type="button"
                onClick={() => setAddrModalOpen(false)}
                className="rounded-lg p-1 text-white/50 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {addrError && (
              <p className="mt-4 rounded-xl border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs text-red-200">
                {addrError}
              </p>
            )}

            <form onSubmit={handleSaveAddress} className="mt-4 space-y-3 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-white/60">Full Name *</label>
                  <input
                    required
                    value={addrForm.fullName}
                    onChange={(e) =>
                      setAddrForm((p) => ({ ...p, fullName: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-white/60">Phone Number *</label>
                  <input
                    required
                    value={addrForm.phone}
                    onChange={(e) =>
                      setAddrForm((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-white/60">Address Line 1 *</label>
                <input
                  required
                  value={addrForm.addressLine1}
                  onChange={(e) =>
                    setAddrForm((p) => ({ ...p, addressLine1: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-white/60">
                    Address Line 2 (optional)
                  </label>
                  <input
                    value={addrForm.addressLine2}
                    onChange={(e) =>
                      setAddrForm((p) => ({
                        ...p,
                        addressLine2: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-white/60">
                    Landmark (optional)
                  </label>
                  <input
                    value={addrForm.landmark}
                    onChange={(e) =>
                      setAddrForm((p) => ({ ...p, landmark: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-white/60">City *</label>
                  <input
                    required
                    value={addrForm.city}
                    onChange={(e) =>
                      setAddrForm((p) => ({ ...p, city: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-white/60">State *</label>
                  <input
                    required
                    value={addrForm.state}
                    onChange={(e) =>
                      setAddrForm((p) => ({ ...p, state: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-white/60">Postal Code *</label>
                  <input
                    required
                    value={addrForm.postalCode}
                    onChange={(e) =>
                      setAddrForm((p) => ({ ...p, postalCode: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 text-white/80">
                <input
                  type="checkbox"
                  checked={addrForm.isDefault}
                  onChange={(e) =>
                    setAddrForm((p) => ({ ...p, isDefault: e.target.checked }))
                  }
                  className="accent-[#D4AF37]"
                />
                Set as default delivery address
              </label>

              <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setAddrModalOpen(false)}
                  className="rounded-full border border-white/15 px-4 py-2 text-white/75"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addrSaving}
                  className="rounded-full bg-[#D4AF37] px-5 py-2 font-semibold text-black disabled:opacity-50"
                >
                  {addrSaving ? "Saving..." : "Save Address"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

