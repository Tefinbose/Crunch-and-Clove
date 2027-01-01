"use client";

import { useCallback, useEffect, useState } from "react";
import { InquiryStatus } from "@prisma/client";
import {
  Mail,
  MessageSquare,
  Phone,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";
import { useConfirmDialog } from "@/components/admin/shared/ConfirmDialog";

type InquiryRow = {
  id: string;
  userId: string | null;
  customerName: string | null;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: InquiryStatus;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
};

const STATUS_BADGE: Record<InquiryStatus, string> = {
  NEW: "bg-blue-50 text-blue-700",
  IN_PROGRESS: "bg-amber-50 text-amber-700",
  RESOLVED: "bg-emerald-50 text-emerald-700",
  CLOSED: "bg-stone-100 text-stone-600",
};

export default function InquiriesClient() {
  const { pushToast } = useToast();
  const { confirm } = useConfirmDialog();

  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
  const [summary, setSummary] = useState({
    NEW: 0,
    IN_PROGRESS: 0,
    RESOLVED: 0,
    CLOSED: 0,
    totalAll: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<InquiryStatus | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [selected, setSelected] = useState<InquiryRow | null>(null);
  const [editStatus, setEditStatus] = useState<InquiryStatus>(InquiryStatus.NEW);
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const loadInquiries = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      params.set("status", statusFilter);
      params.set("page", String(page));
      if (search.trim()) params.set("q", search.trim());

      const res = await fetch(`/api/v1/admin/inquiries?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load inquiries");
      }
      setInquiries(json.data.items ?? []);
      setSummary(
        json.data.summary ?? {
          NEW: 0,
          IN_PROGRESS: 0,
          RESOLVED: 0,
          CLOSED: 0,
          totalAll: 0,
        },
      );
      setTotalPages(json.meta?.totalPages ?? 1);
    } catch (err) {
      pushToast({
        title: "Error",
        description:
          err instanceof Error ? err.message : "Could not load inquiries",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast, search, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void loadInquiries();
    });
    return () => {
      cancelled = true;
    };
  }, [loadInquiries]);

  function openDetail(row: InquiryRow) {
    setSelected(row);
    setEditStatus(row.status);
    setEditNotes(row.adminNotes ?? "");
  }

  async function handleSaveUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || saving) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/admin/inquiries/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editStatus,
          adminNotes: editNotes.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update inquiry");
      }
      pushToast({ title: "Inquiry updated", type: "success" });
      setSelected(json.data.inquiry);
      await loadInquiries();
    } catch (err) {
      pushToast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Error saving notes",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row: InquiryRow) {
    const ok = await confirm({
      title: "Delete contact inquiry?",
      description: `Remove inquiry from ${row.name} (${row.email}) permanently?`,
      confirmLabel: "Delete Inquiry",
      tone: "danger",
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/v1/admin/inquiries/${row.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to delete inquiry");
      }
      pushToast({ title: "Inquiry deleted", type: "success" });
      if (selected?.id === row.id) setSelected(null);
      await loadInquiries();
    } catch (err) {
      pushToast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Could not delete",
        type: "error",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          Contact Inquiries
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Review, triage, and track messages submitted via the storefront
          contact page.
        </p>
      </div>

      {/* Summary Row */}
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "New", count: summary.NEW, cls: "text-blue-700" },
          {
            label: "In Progress",
            count: summary.IN_PROGRESS,
            cls: "text-amber-700",
          },
          {
            label: "Resolved",
            count: summary.RESOLVED,
            cls: "text-emerald-700",
          },
          { label: "Closed", count: summary.CLOSED, cls: "text-stone-600" },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-[#e8e2d9] bg-white p-5"
          >
            <p className={`text-xs font-medium uppercase tracking-wider ${card.cls}`}>
              {card.label}
            </p>
            <p className="mt-2 text-2xl font-semibold text-stone-900">
              {card.count}
            </p>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e8e2d9] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            ["ALL", "NEW", "IN_PROGRESS", "RESOLVED", "CLOSED"] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setPage(1);
                setStatusFilter(st);
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                statusFilter === st
                  ? "bg-stone-900 text-[#D4AF37]"
                  : "bg-[#faf8f3] text-stone-600 hover:bg-stone-100"
              }`}
            >
              {st === "ALL" ? "All" : st.replace("_", " ")}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search name, email, subject..."
            className="w-full rounded-xl border border-[#e8e2d9] py-2 pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="h-56 animate-pulse rounded-2xl border border-[#e8e2d9] bg-white" />
      ) : inquiries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d8d0c4] bg-white p-12 text-center">
          <MessageSquare className="mx-auto text-stone-400" size={30} />
          <p className="mt-3 font-medium text-stone-900">
            No inquiries match your filters
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#e8e2d9] bg-white">
          {/* Mobile Cards */}
          <div className="divide-y divide-[#e8e2d9] md:hidden">
            {inquiries.map((row) => (
              <div key={row.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-stone-900">
                      {row.subject}
                    </p>
                    <p className="truncate text-xs text-stone-600">
                      {row.name} · {row.email}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-medium ${STATUS_BADGE[row.status]}`}
                  >
                    {row.status.replace("_", " ")}
                  </span>
                </div>
                <p className="line-clamp-2 text-xs text-stone-500">
                  {row.message}
                </p>
                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="text-[11px] text-stone-400">
                    {new Date(row.createdAt).toLocaleDateString("en-IN")}
                  </span>
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openDetail(row)}
                      className="rounded-xl border border-[#e8e2d9] px-3 py-1.5 text-xs font-medium text-stone-700"
                    >
                      Manage
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(row)}
                      aria-label="Delete inquiry"
                      className="rounded-xl border border-red-200 p-1.5 text-red-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#e8e2d9] bg-[#faf8f3] text-xs uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-5 py-3.5">Sender</th>
                  <th className="px-5 py-3.5">Subject &amp; Message</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Received</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8e2d9]">
                {inquiries.map((row) => (
                  <tr key={row.id} className="hover:bg-[#faf8f3]/60">
                    <td className="px-5 py-4 align-top">
                      <p className="font-medium text-stone-900">{row.name}</p>
                      <p className="text-xs text-stone-500">{row.email}</p>
                      {row.phone && (
                        <p className="text-xs text-stone-400">{row.phone}</p>
                      )}
                    </td>
                    <td className="px-5 py-4 align-top">
                      <p className="font-medium text-stone-800">{row.subject}</p>
                      <p className="mt-0.5 line-clamp-2 max-w-md text-xs text-stone-500">
                        {row.message}
                      </p>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${STATUS_BADGE[row.status]}`}
                      >
                        {row.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-5 py-4 align-top text-xs text-stone-500">
                      {new Date(row.createdAt).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-5 py-4 align-top text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openDetail(row)}
                          className="rounded-xl border border-[#e8e2d9] px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                        >
                          Manage
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(row)}
                          aria-label="Delete inquiry"
                          className="rounded-xl border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-xl border border-[#e8e2d9] bg-white px-3.5 py-2 text-xs font-medium disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-stone-600">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-xl border border-[#e8e2d9] bg-white px-3.5 py-2 text-xs font-medium disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#e8e2d9] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#e8e2d9] pb-4">
              <div>
                <h2 className="text-lg font-semibold text-stone-900">
                  {selected.subject}
                </h2>
                <p className="text-xs text-stone-500">
                  Received{" "}
                  {new Date(selected.createdAt).toLocaleString("en-IN")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-[#e8e2d9] bg-[#faf8f3] p-4 text-sm space-y-1.5">
                <p className="font-semibold text-stone-900">{selected.name}</p>
                <p className="flex items-center gap-2 text-xs text-stone-600">
                  <Mail size={13} /> {selected.email}
                </p>
                {selected.phone && (
                  <p className="flex items-center gap-2 text-xs text-stone-600">
                    <Phone size={13} /> {selected.phone}
                  </p>
                )}
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                  Customer Message
                </p>
                <p className="mt-1.5 whitespace-pre-line rounded-xl border border-[#e8e2d9] p-4 text-sm leading-relaxed text-stone-700">
                  {selected.message}
                </p>
              </div>

              <form onSubmit={handleSaveUpdate} className="space-y-4 pt-2">
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Inquiry Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as InquiryStatus)
                    }
                    className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                  >
                    <option value={InquiryStatus.NEW}>NEW</option>
                    <option value={InquiryStatus.IN_PROGRESS}>IN PROGRESS</option>
                    <option value={InquiryStatus.RESOLVED}>RESOLVED</option>
                    <option value={InquiryStatus.CLOSED}>CLOSED</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Internal Admin Notes
                  </label>
                  <textarea
                    rows={3}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Record follow-up notes or resolution summary..."
                    className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-3 border-t border-[#e8e2d9] pt-4">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded-xl border border-[#e8e2d9] px-4 py-2 text-sm font-medium text-stone-700"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-[#D4AF37] disabled:opacity-60"
                  >
                    <Save size={15} />
                    {saving ? "Saving..." : "Save Status & Notes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

