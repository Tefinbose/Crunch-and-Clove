"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  Mail,
  Save,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";
import type {
  AdminStoreSettingsDTO,
  IntegrationStatusDTO,
} from "@/lib/services/settings.service";

const TIMEZONE_OPTIONS = [
  "Asia/Kolkata",
  "UTC",
  "Asia/Dubai",
  "Europe/London",
  "America/New_York",
];

export default function SettingsClient() {
  const { pushToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [settings, setSettings] = useState<AdminStoreSettingsDTO | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationStatusDTO | null>(
    null,
  );

  const loadSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/admin/settings", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load store settings");
      }
      setSettings(json.data.settings);
      setIntegrations(json.data.integrations);
    } catch (err) {
      pushToast({
        type: "error",
        title: "Error",
        description:
          err instanceof Error ? err.message : "Could not load store settings",
      });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void loadSettings();
    });
    return () => {
      cancelled = true;
    };
  }, [loadSettings]);

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !settings) return;
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "crunch-and-clove/brand");
      const res = await fetch("/api/v1/admin/uploads", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Logo upload failed");
      }
      setSettings({ ...settings, storeLogoUrl: json.data.url });
      pushToast({ type: "success", title: "Logo uploaded" });
    } catch (err) {
      pushToast({
        type: "error",
        title: "Upload failed",
        description:
          err instanceof Error ? err.message : "Could not upload logo",
      });
    } finally {
      setUploadingLogo(false);
      e.target.value = "";
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/v1/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to save store settings");
      }
      setSettings(json.data.settings);
      setIntegrations(json.data.integrations);
      pushToast({
        type: "success",
        title: "Settings saved",
        description: "Storefront, shipping, tax, and checkout rules updated.",
      });
    } catch (err) {
      pushToast({
        type: "error",
        title: "Save failed",
        description:
          err instanceof Error ? err.message : "Please verify form inputs",
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading || !settings) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-36 animate-pulse rounded-2xl border border-[#e8e2d9] bg-white"
          />
        ))}
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Store Settings
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Configure storefront identity, shipping rates, tax rules, payment
            methods, and cancellation policies.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-medium text-[#D4AF37] transition hover:bg-stone-800 disabled:opacity-60"
        >
          <Save size={16} />
          {saving ? "Saving..." : "Save Store Settings"}
        </button>
      </div>

      {/* Brand Identity & Contact */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-[#e8e2d9] bg-white p-6">
          <h2 className="text-base font-semibold text-stone-900">
            Store Identity &amp; Logo
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Store Name *
              </label>
              <input
                type="text"
                required
                value={settings.storeName}
                onChange={(e) =>
                  setSettings({ ...settings, storeName: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Brand House / Parent *
              </label>
              <input
                type="text"
                required
                value={settings.brandHouse}
                onChange={(e) =>
                  setSettings({ ...settings, brandHouse: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700">
              Custom Logo URL (Leave blank for default crest)
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={settings.storeLogoUrl}
                onChange={(e) =>
                  setSettings({ ...settings, storeLogoUrl: e.target.value })
                }
                placeholder="https://res.cloudinary.com/... or /images/..."
                className="w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
              {integrations?.cloudinaryConfigured && (
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[#e8e2d9] px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50">
                  <Upload size={14} />
                  {uploadingLogo ? "..." : "Upload"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    onChange={handleLogoUpload}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Support Email
              </label>
              <input
                type="email"
                value={settings.supportEmail}
                onChange={(e) =>
                  setSettings({ ...settings, supportEmail: e.target.value })
                }
                placeholder="care@crunchandclove.in"
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Support Phone
              </label>
              <input
                type="text"
                value={settings.supportPhone}
                onChange={(e) =>
                  setSettings({ ...settings, supportPhone: e.target.value })
                }
                placeholder="+91 98765 43210"
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700">
              Business Address
            </label>
            <textarea
              rows={2}
              value={settings.businessAddress}
              onChange={(e) =>
                setSettings({ ...settings, businessAddress: e.target.value })
              }
              className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Instagram URL (https://)
              </label>
              <input
                type="url"
                value={settings.socialInstagramUrl}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    socialInstagramUrl: e.target.value,
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Facebook URL (https://)
              </label>
              <input
                type="url"
                value={settings.socialFacebookUrl}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    socialFacebookUrl: e.target.value,
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Currency, Shipping, Tax, Cancellation */}
        <div className="space-y-4 rounded-2xl border border-[#e8e2d9] bg-white p-6">
          <h2 className="text-base font-semibold text-stone-900">
            Currency, Shipping, Tax &amp; Order Rules
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Currency
              </label>
              <select
                value={settings.currency}
                onChange={(e) =>
                  setSettings({ ...settings, currency: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="AED">AED</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Store Timezone
              </label>
              <select
                value={settings.storeTimezone}
                onChange={(e) =>
                  setSettings({ ...settings, storeTimezone: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              >
                {TIMEZONE_OPTIONS.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Shipping Fee
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={settings.shippingCharge}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    shippingCharge: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Free Shipping Over
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={settings.freeShippingThreshold}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    freeShippingThreshold: Math.max(
                      0,
                      Number(e.target.value) || 0,
                    ),
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Min Order Value
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={settings.minOrderValue}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    minOrderValue: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Tax Label
              </label>
              <input
                type="text"
                value={settings.taxLabel}
                onChange={(e) =>
                  setSettings({ ...settings, taxLabel: e.target.value })
                }
                placeholder="GST"
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Tax Percentage (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={settings.taxPercentage}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    taxPercentage: Math.min(
                      100,
                      Math.max(0, Number(e.target.value) || 0),
                    ),
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-stone-100 pt-4">
            <label className="flex items-center justify-between text-sm text-stone-800">
              <span>Allow Cash on Delivery (COD)</span>
              <input
                type="checkbox"
                checked={settings.codEnabled}
                onChange={(e) =>
                  setSettings({ ...settings, codEnabled: e.target.checked })
                }
                className="h-4 w-4 rounded border-stone-300"
              />
            </label>

            <label className="flex items-center justify-between text-sm text-stone-800">
              <span>
                Allow Razorpay Online Payments
                {!integrations?.razorpayConfigured && (
                  <span className="ml-2 text-xs text-amber-600">
                    (Configure env keys first)
                  </span>
                )}
              </span>
              <input
                type="checkbox"
                disabled={!integrations?.razorpayConfigured}
                checked={settings.onlinePaymentsEnabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    onlinePaymentsEnabled: e.target.checked,
                  })
                }
                className="h-4 w-4 rounded border-stone-300 disabled:opacity-40"
              />
            </label>

            <label className="flex items-center justify-between text-sm text-stone-800">
              <span>Allow Customer Self-Service Order Cancellation</span>
              <input
                type="checkbox"
                checked={settings.orderCancellationEnabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    orderCancellationEnabled: e.target.checked,
                  })
                }
                className="h-4 w-4 rounded border-stone-300"
              />
            </label>

            <div>
              <label className="block text-xs font-medium text-stone-700">
                Customer Cancellation Window (Hours, 0 = Anytime before dispatch)
              </label>
              <input
                type="number"
                min={0}
                max={720}
                disabled={!settings.orderCancellationEnabled}
                value={settings.orderCancellationWindowHours}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    orderCancellationWindowHours: Math.max(
                      0,
                      Math.floor(Number(e.target.value) || 0),
                    ),
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm disabled:opacity-50"
              />
            </div>

            <label className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-sm text-amber-900">
              <span>Store Checkout Maintenance Mode (Pauses New Orders)</span>
              <input
                type="checkbox"
                checked={settings.maintenanceMode}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    maintenanceMode: e.target.checked,
                  })
                }
                className="h-4 w-4 rounded border-amber-400"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Integration Status Panel (Secrets Never Exposed) */}
      {integrations && (
        <div className="rounded-2xl border border-[#e8e2d9] bg-white p-6">
          <h2 className="text-base font-semibold text-stone-900">
            System &amp; Integration Status
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Environment configuration status checked safely on the server. Secret
            keys are never returned to the browser.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                name: "TiDB Cloud MySQL",
                ok: integrations.databaseConnected,
                okLabel: "Connected",
                offLabel: "Disconnected",
                icon: Database,
              },
              {
                name: "Razorpay Gateway",
                ok: integrations.razorpayConfigured,
                okLabel: "Configured",
                offLabel: "Keys Not Configured",
                icon: ShieldAlert,
              },
              {
                name: "Cloudinary Storage",
                ok: integrations.cloudinaryConfigured,
                okLabel: "Configured",
                offLabel: "URL-Only Mode",
                icon: Upload,
              },
              {
                name: "Transactional Email",
                ok: integrations.emailProviderConfigured,
                okLabel: "Configured",
                offLabel: "Disabled (Dev)",
                icon: Mail,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded-xl border border-[#e8e2d9] bg-[#faf8f3] p-4"
                >
                  <div className="flex items-center gap-3">
                    <Icon size={17} className="text-stone-600" />
                    <div>
                      <p className="text-xs font-semibold text-stone-900">
                        {item.name}
                      </p>
                      <p
                        className={`mt-0.5 text-[11px] font-medium ${
                          item.ok ? "text-emerald-700" : "text-amber-700"
                        }`}
                      >
                        {item.ok ? item.okLabel : item.offLabel}
                      </p>
                    </div>
                  </div>
                  <CheckCircle2
                    size={16}
                    className={item.ok ? "text-emerald-600" : "text-stone-300"}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </form>
  );
}

