"use client";

import { useState } from "react";
import type { SafeAuthUser } from "@/lib/auth/session";
import { useToast } from "@/components/admin/shared/ToastProvider";

export default function AdminProfileClient({
  initialAdmin,
}: {
  initialAdmin: SafeAuthUser;
}) {
  const { pushToast } = useToast();

  const [name, setName] = useState(initialAdmin.name ?? "");
  const [phone, setPhone] = useState(initialAdmin.phone ?? "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/v1/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        pushToast({
          type: "error",
          title: "Profile update failed",
          description: json.message,
        });
        return;
      }
      pushToast({ type: "success", title: "Profile updated" });
    } catch {
      pushToast({ type: "error", title: "Network error updating profile" });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      const res = await fetch("/api/v1/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intent: "password",
          currentPassword,
          newPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        pushToast({
          type: "error",
          title: "Password change failed",
          description: json.message,
        });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      pushToast({ type: "success", title: "Password updated" });
    } catch {
      pushToast({ type: "error", title: "Network error changing password" });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#1C1917]">
          Admin Profile &amp; Security
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Manage your administrator account details and password.
        </p>
      </div>

      <form
        onSubmit={handleProfileSubmit}
        className="space-y-4 rounded-2xl border border-[#E7E2D8] bg-white p-6"
      >
        <h2 className="text-base font-semibold text-[#1C1917]">
          Account Information
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-stone-600">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600">
              Email Address
            </label>
            <input
              type="email"
              disabled
              value={initialAdmin.email ?? ""}
              className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-500"
            />
          </div>
        </div>

        <div className="max-w-sm">
          <label className="block text-xs font-medium text-stone-600">
            Phone Number
          </label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 ..."
            className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="rounded-xl bg-[#1C1917] px-5 py-2.5 text-xs font-semibold text-[#D4AF37] transition hover:bg-stone-800 disabled:opacity-60"
        >
          {savingProfile ? "Saving..." : "Save Profile"}
        </button>
      </form>

      <form
        onSubmit={handlePasswordSubmit}
        className="space-y-4 rounded-2xl border border-[#E7E2D8] bg-white p-6"
      >
        <h2 className="text-base font-semibold text-[#1C1917]">
          Change Password
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-stone-600">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600">
              New Password (min 10 chars)
            </label>
            <input
              type="password"
              required
              minLength={10}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingPassword}
          className="rounded-xl border border-[#1C1917] px-5 py-2.5 text-xs font-semibold text-[#1C1917] transition hover:bg-[#1C1917] hover:text-[#D4AF37] disabled:opacity-60"
        >
          {savingPassword ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}

