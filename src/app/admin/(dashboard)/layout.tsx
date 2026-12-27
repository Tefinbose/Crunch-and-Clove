import { Suspense } from "react";
import { requireAdminPage } from "@/lib/auth/session";
import AdminShell from "@/components/admin/layout/AdminShell";

export const instant = false;

async function AdminSessionGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdminPage();
  return <AdminShell admin={admin}>{children}</AdminShell>;
}

function AdminLayoutSkeleton() {
  return (
    <div className="flex min-h-screen bg-[#F7F5EF] font-body">
      <div className="hidden w-64 shrink-0 bg-[#141210] lg:block" />
      <div className="flex-1 p-6">
        <div className="h-12 w-full animate-pulse rounded-xl bg-white" />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-[#E7E2D8] bg-white"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AdminLayoutSkeleton />}>
      <AdminSessionGate>{children}</AdminSessionGate>
    </Suspense>
  );
}

