"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  Plus,
  Tag,
  X,
} from "lucide-react";
import { useCart } from "@/components/store/CartProvider";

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

type CheckoutQuote = {
  items: {
    variantId: string;
    productName: string;
    sku: string;
    weightGrams: number;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
  coupon: {
    code: string;
    description: string | null;
    type: "PERCENTAGE" | "FIXED";
    value: number;
    freeShipping: boolean;
  } | null;
  totals: {
    subtotal: number;
    discountAmount: number;
    shippingAmount: number;
    taxAmount: number;
    total: number;
  };
  paymentCapabilities: {
    codEnabled: boolean;
    onlinePaymentsEnabled: boolean;
    razorpayConfigured: boolean;
  };
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (resp: Record<string, unknown>) => void) => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function makeIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `cc-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export default function CheckoutClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { items, authenticated, user, loading: cartLoading, syncWithAuth } =
    useCart();

  const initialCoupon = searchParams.get("coupon") ?? "";

  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(true);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("NEW");
  const [saveAddress, setSaveAddress] = useState(true);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("India");
  const [notes, setNotes] = useState("");

  const [couponInput, setCouponInput] = useState(initialCoupon);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(
    initialCoupon ? initialCoupon.toUpperCase() : null,
  );
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<"COD" | "RAZORPAY">("COD");
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    makeIdempotencyKey(),
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fetchQuote = useCallback(
    async (couponToValidate: string | null) => {
      try {
        const res = await fetch("/api/v1/checkout/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            couponCode: couponToValidate,
            items: authenticated
              ? undefined
              : items.map((i) => ({ sku: i.sku, quantity: i.quantity })),
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          setQuoteError(json.message ?? "Unable to validate checkout cart.");
          if (couponToValidate) {
            setCouponFeedback(json.message ?? "Coupon invalid.");
            setAppliedCouponCode(null);
          }
          return false;
        }
        setQuote(json.data.quote);
        setQuoteError(null);
        setCouponFeedback(null);
        return true;
      } catch {
        setQuoteError("Network error validating checkout summary.");
        return false;
      } finally {
        setQuoteLoading(false);
      }
    },
    [authenticated, items],
  );

  useEffect(() => {
    if (cartLoading) return;
    let active = true;

    const loadAll = async () => {
      if (authenticated) {
        setFullName((prev) => prev || user?.name || "");
        setEmail((prev) => prev || user?.email || "");
        setPhone((prev) => prev || user?.phone || "");

        const addrRes = await fetch("/api/v1/customer/addresses", {
          cache: "no-store",
        });
        if (active && addrRes.ok) {
          const addrJson = await addrRes.json();
          const list: SavedAddress[] = addrJson.data?.addresses ?? [];
          setAddresses(list);
          const def = list.find((a) => a.isDefault) ?? list[0];
          if (def) {
            setSelectedAddressId(def.id);
          }
        }
      }

      if (active) {
        await fetchQuote(appliedCouponCode);
      }
    };

    void loadAll();
    return () => {
      active = false;
    };
  }, [cartLoading, authenticated, user, fetchQuote, appliedCouponCode]);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponFeedback(null);
    const ok = await fetchQuote(code);
    if (ok) {
      setAppliedCouponCode(code);
      setIdempotencyKey(makeIdempotencyKey());
    }
  };

  const handleRemoveCoupon = async () => {
    setCouponInput("");
    setAppliedCouponCode(null);
    setCouponFeedback(null);
    setIdempotencyKey(makeIdempotencyKey());
    await fetchQuote(null);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    try {
      const usingSavedAddress =
        authenticated && selectedAddressId !== "NEW" && addresses.length > 0;

      const payload = {
        ...(usingSavedAddress
          ? { addressId: selectedAddressId }
          : {
              address: {
                fullName,
                email,
                phone,
                addressLine1,
                addressLine2: addressLine2 || null,
                landmark: landmark || null,
                city,
                state: stateName,
                postalCode,
                country,
              },
              saveAddress: authenticated ? saveAddress : false,
            }),
        couponCode: appliedCouponCode,
        paymentMethod,
        notes: notes || null,
        idempotencyKey,
        items: authenticated
          ? undefined
          : items.map((i) => ({ sku: i.sku, quantity: i.quantity })),
      };

      const res = await fetch("/api/v1/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setSubmitError(
          json.error?.details?.[0]?.message ??
            json.message ??
            "Order could not be placed. Please review your details.",
        );
        return;
      }

      const { order, receiptToken } = json.data as {
        order: {
          id: string;
          orderNumber: string;
          total: number;
          paymentMethod: "COD" | "RAZORPAY";
        };
        receiptToken: string;
      };

      if (order.paymentMethod === "COD") {
        if (!authenticated && typeof window !== "undefined") {
          window.localStorage.removeItem("crunch-and-clove-cart-v1");
        }
        await syncWithAuth();
        router.push(
          `/checkout/success?orderNumber=${encodeURIComponent(order.orderNumber)}&token=${encodeURIComponent(receiptToken)}`,
        );
        return;
      }

      // Razorpay flow (only reachable when Razorpay credentials & online payments are enabled)
      const rzpRes = await fetch("/api/v1/payments/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, receiptToken }),
      });
      const rzpJson = await rzpRes.json();
      if (!rzpRes.ok || !rzpJson.success) {
        router.push(
          `/checkout/failed?orderNumber=${encodeURIComponent(order.orderNumber)}&reason=${encodeURIComponent(rzpJson.message ?? "Gateway initialization failed")}`,
        );
        return;
      }

      const scriptOk = await loadRazorpayScript();
      if (!scriptOk || !window.Razorpay) {
        router.push(
          `/checkout/failed?orderNumber=${encodeURIComponent(order.orderNumber)}&reason=${encodeURIComponent("Could not load Razorpay checkout script")}`,
        );
        return;
      }

      const gw = rzpJson.data.gateway as {
        keyId: string;
        amount: number;
        currency: string;
        razorpayOrderId: string;
      };

      const rzp = new window.Razorpay({
        key: gw.keyId,
        amount: gw.amount,
        currency: gw.currency,
        name: "Crunch & Clove",
        description: `Order ${order.orderNumber}`,
        order_id: gw.razorpayOrderId,
        prefill: {
          name: fullName || user?.name || "",
          email: email || user?.email || "",
          contact: phone || user?.phone || "",
        },
        handler: async (resp: Record<string, unknown>) => {
          const verifyRes = await fetch("/api/v1/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: order.id,
              receiptToken,
              razorpayOrderId: resp.razorpay_order_id,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            }),
          });
          if (verifyRes.ok) {
            if (!authenticated && typeof window !== "undefined") {
              window.localStorage.removeItem("crunch-and-clove-cart-v1");
            }
            await syncWithAuth();
            router.push(
              `/checkout/success?orderNumber=${encodeURIComponent(order.orderNumber)}&token=${encodeURIComponent(receiptToken)}`,
            );
          } else {
            router.push(
              `/checkout/failed?orderNumber=${encodeURIComponent(order.orderNumber)}&reason=${encodeURIComponent("Payment signature verification failed")}`,
            );
          }
        },
      });

      rzp.on("payment.failed", (resp) => {
        const desc =
          (resp?.error as { description?: string } | undefined)?.description ??
          "Payment was declined";
        router.push(
          `/checkout/failed?orderNumber=${encodeURIComponent(order.orderNumber)}&reason=${encodeURIComponent(desc)}`,
        );
      });
      rzp.open();
    } catch {
      setSubmitError("Network error submitting your order. Please retry safely.");
    } finally {
      setSubmitting(false);
    }
  };

  if (cartLoading || quoteLoading) {
    return (
      <section className="min-h-[75vh] bg-[#F7F5EF] px-5 py-16 sm:px-8 lg:px-16">
        <div className="mx-auto max-w-[1280px] space-y-6">
          <div className="h-10 w-60 animate-pulse rounded-xl bg-white" />
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="h-96 animate-pulse rounded-3xl bg-white lg:col-span-7" />
            <div className="h-80 animate-pulse rounded-3xl bg-[#0B0B0B]/10 lg:col-span-5" />
          </div>
        </div>
      </section>
    );
  }

  if (!quote || quote.items.length === 0) {
    return (
      <section className="min-h-[75vh] bg-[#F7F5EF] px-5 py-20 text-[#0B0B0B] sm:px-8 lg:px-16">
        <div className="mx-auto max-w-xl rounded-3xl border border-[#0B0B0B]/10 bg-white p-10 text-center">
          <AlertTriangle size={30} className="mx-auto text-amber-600" />
          <h1 className="mt-4 font-heading text-3xl font-semibold">
            {quoteError ? "Checkout Needs Attention" : "Your bag is empty"}
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            {quoteError ?? "Add roasted cashews to your bag before checking out."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/cart"
              className="rounded-full border border-[#0B0B0B]/20 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0B0B0B]"
            >
              Return to Bag
            </Link>
            <Link
              href="/shop"
              className="rounded-full bg-[#0B0B0B] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]"
            >
              Explore Shop
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const caps = quote.paymentCapabilities;

  return (
    <section className="min-h-[80vh] bg-[#F7F5EF] px-5 py-12 text-[#0B0B0B] sm:px-8 lg:px-16 lg:py-16">
      <div className="mx-auto max-w-[1280px]">
        <Link
          href="/cart"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[2.5px] text-gray-500 hover:text-[#0B0B0B]"
        >
          <ArrowLeft size={14} /> Back to Bag
        </Link>

        <div className="mt-4 border-b border-[#0B0B0B]/10 pb-6">
          <p className="text-[11px] uppercase tracking-[4px] text-[#2E7D32]">
            Secure Checkout
          </p>
          <h1 className="mt-2 font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
            Complete Your Order
          </h1>
        </div>

        <form onSubmit={handlePlaceOrder} className="mt-10 grid gap-10 lg:grid-cols-12">
          {/* Left: Delivery & Payment */}
          <div className="space-y-8 lg:col-span-7">
            {/* Delivery Address */}
            <div className="rounded-3xl border border-[#0B0B0B]/10 bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-heading text-2xl font-semibold">
                  <MapPin size={20} className="text-[#A87C1D]" />
                  Delivery Address
                </h2>
                {!authenticated && (
                  <Link
                    href="/account?next=%2Fcheckout"
                    className="text-xs font-medium text-[#2E7D32] hover:underline"
                  >
                    Sign in for saved addresses &rarr;
                  </Link>
                )}
              </div>

              {authenticated && addresses.length > 0 && (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {addresses.map((addr) => {
                    const active = selectedAddressId === addr.id;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => setSelectedAddressId(addr.id)}
                        className={`rounded-2xl border p-4 text-left text-xs transition ${
                          active
                            ? "border-[#0B0B0B] bg-[#F7F5EF] ring-1 ring-[#0B0B0B]"
                            : "border-gray-200 hover:border-[#D4AF37]"
                        }`}
                      >
                        <div className="flex items-center justify-between font-semibold text-[#0B0B0B]">
                          <span>{addr.fullName}</span>
                          {addr.isDefault && (
                            <span className="rounded-full bg-[#D4AF37]/20 px-2 py-0.5 text-[10px] text-[#8B6914]">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-gray-500">{addr.phone}</p>
                        <p className="mt-1.5 text-gray-600">
                          {addr.addressLine1}
                          {addr.addressLine2 ? `, ${addr.addressLine2}` : ""}
                        </p>
                        <p className="text-gray-600">
                          {addr.city}, {addr.state} — {addr.postalCode}
                        </p>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setSelectedAddressId("NEW")}
                    className={`flex items-center justify-center gap-2 rounded-2xl border p-4 text-xs font-semibold transition ${
                      selectedAddressId === "NEW"
                        ? "border-[#0B0B0B] bg-[#F7F5EF] text-[#0B0B0B]"
                        : "border-dashed border-gray-300 text-gray-600 hover:border-[#D4AF37]"
                    }`}
                  >
                    <Plus size={15} /> Deliver to a new address
                  </button>
                </div>
              )}

              {(selectedAddressId === "NEW" || addresses.length === 0) && (
                <div className="mt-6 grid gap-4 text-xs sm:grid-cols-2">
                  <div>
                    <label className="block font-medium text-gray-700">
                      Full Name *
                    </label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#0B0B0B] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-gray-700">
                      Phone Number *
                    </label>
                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#0B0B0B] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-gray-700">
                      Email Address (for order updates)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#0B0B0B] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-gray-700">
                      Address Line 1 *
                    </label>
                    <input
                      required
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      placeholder="House / Flat No., Building, Street"
                      className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#0B0B0B] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-gray-700">
                      Address Line 2 (optional)
                    </label>
                    <input
                      value={addressLine2}
                      onChange={(e) => setAddressLine2(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#0B0B0B]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-gray-700">
                      Landmark (optional)
                    </label>
                    <input
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#0B0B0B]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-gray-700">
                      City *
                    </label>
                    <input
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#0B0B0B]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-gray-700">
                      State *
                    </label>
                    <input
                      required
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#0B0B0B]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-gray-700">
                      Postal Code *
                    </label>
                    <input
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#0B0B0B]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-gray-700">
                      Country *
                    </label>
                    <input
                      required
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#0B0B0B]"
                    />
                  </div>
                  {authenticated && (
                    <label className="flex items-center gap-2 text-gray-700 sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={saveAddress}
                        onChange={(e) => setSaveAddress(e.target.checked)}
                        className="accent-[#0B0B0B]"
                      />
                      Save this address to my account
                    </label>
                  )}
                </div>
              )}

              <div className="mt-5">
                <label className="block text-xs font-medium text-gray-700">
                  Delivery Note (optional)
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional delivery instructions..."
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#0B0B0B]"
                />
              </div>
            </div>

            {/* Payment Method */}
            <div className="rounded-3xl border border-[#0B0B0B]/10 bg-white p-6 sm:p-8">
              <h2 className="flex items-center gap-2 font-heading text-2xl font-semibold">
                <Lock size={19} className="text-[#A87C1D]" />
                Payment Method
              </h2>

              <div className="mt-5 space-y-3 text-sm">
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                    !caps.codEnabled
                      ? "cursor-not-allowed border-gray-200 bg-gray-50 opacity-55"
                      : paymentMethod === "COD"
                        ? "border-[#0B0B0B] bg-[#F7F5EF] ring-1 ring-[#0B0B0B]"
                        : "border-gray-200 hover:border-[#D4AF37]"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    disabled={!caps.codEnabled}
                    checked={paymentMethod === "COD"}
                    onChange={() => setPaymentMethod("COD")}
                    className="mt-1 accent-[#0B0B0B]"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 font-semibold text-[#0B0B0B]">
                      <Banknote size={17} className="text-[#2E7D32]" />
                      Cash on Delivery (COD)
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      {caps.codEnabled
                        ? "Pay via cash or UPI when your order arrives at your doorstep."
                        : "Currently unavailable."}
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 rounded-2xl border p-4 transition ${
                    !caps.onlinePaymentsEnabled
                      ? "cursor-not-allowed border-gray-200 bg-gray-50 opacity-60"
                      : paymentMethod === "RAZORPAY"
                        ? "cursor-pointer border-[#0B0B0B] bg-[#F7F5EF] ring-1 ring-[#0B0B0B]"
                        : "cursor-pointer border-gray-200 hover:border-[#D4AF37]"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    disabled={!caps.onlinePaymentsEnabled}
                    checked={paymentMethod === "RAZORPAY"}
                    onChange={() => setPaymentMethod("RAZORPAY")}
                    className="mt-1 accent-[#0B0B0B]"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 font-semibold text-[#0B0B0B]">
                      <CreditCard size={17} className="text-[#A87C1D]" />
                      Online Payment (Razorpay — UPI / Cards / Netbanking)
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      {caps.onlinePaymentsEnabled
                        ? "Instant encrypted checkout powered by Razorpay."
                        : "Online payments are disabled until Razorpay credentials are configured."}
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Right: Order Summary */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24 rounded-3xl bg-[#0B0B0B] p-7 text-white">
              <h2 className="font-heading text-2xl font-semibold text-[#D4AF37]">
                Order Summary
              </h2>

              <ul className="mt-5 divide-y divide-white/10 text-xs">
                {quote.items.map((item) => (
                  <li
                    key={item.variantId}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-white">
                        {item.productName}
                      </p>
                      <p className="text-white/50">
                        {item.weightGrams} g &times; {item.quantity}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums text-[#D4AF37]">
                      ₹{item.lineTotal}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Coupon */}
              <div className="mt-5 border-t border-white/10 pt-5">
                <div className="flex gap-2">
                  <div className="flex flex-1 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-2">
                    <Tag size={14} className="text-[#D4AF37]" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) =>
                        setCouponInput(e.target.value.toUpperCase())
                      }
                      placeholder="Coupon code"
                      className="w-full bg-transparent text-xs uppercase text-white placeholder:normal-case placeholder:text-white/35 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={!couponInput.trim()}
                    className="rounded-full border border-[#D4AF37]/40 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] hover:bg-[#D4AF37] hover:text-black disabled:opacity-40"
                  >
                    Apply
                  </button>
                </div>

                {couponFeedback && (
                  <p className="mt-2 text-xs text-red-400">{couponFeedback}</p>
                )}

                {quote.coupon && (
                  <div className="mt-2.5 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-300">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 size={13} />
                      <strong>{quote.coupon.code}</strong> applied
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-white/60 hover:text-white"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-5 space-y-2.5 border-t border-white/10 pt-5 text-sm">
                <div className="flex justify-between text-white/70">
                  <span>Subtotal</span>
                  <span className="tabular-nums">₹{quote.totals.subtotal}</span>
                </div>
                {quote.totals.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Discount</span>
                    <span className="tabular-nums">
                      -₹{quote.totals.discountAmount}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-white/70">
                  <span>Shipping</span>
                  <span className="tabular-nums">
                    {quote.totals.shippingAmount === 0
                      ? "Free"
                      : `₹${quote.totals.shippingAmount}`}
                  </span>
                </div>
                {quote.totals.taxAmount > 0 && (
                  <div className="flex justify-between text-white/70">
                    <span>Tax</span>
                    <span className="tabular-nums">₹{quote.totals.taxAmount}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-white/10 pt-3 text-base font-semibold text-[#D4AF37]">
                  <span>Total Payable</span>
                  <span className="tabular-nums">₹{quote.totals.total}</span>
                </div>
              </div>

              {submitError && (
                <div className="mt-4 rounded-xl border border-red-500/40 bg-red-950/50 p-3 text-xs text-red-200">
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || (!caps.codEnabled && !caps.onlinePaymentsEnabled)}
                className="mt-6 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] py-3.5 text-xs font-semibold uppercase tracking-[2px] text-black transition hover:shadow-[0_12px_32px_-8px_rgba(212,175,55,0.9)] disabled:opacity-50"
              >
                {submitting
                  ? "Placing Order..."
                  : paymentMethod === "RAZORPAY"
                    ? `Pay ₹${quote.totals.total}`
                    : `Place Order (₹${quote.totals.total})`}
                <ArrowRight size={14} />
              </button>
            </div>
          </aside>
        </form>
      </div>
    </section>
  );
}

