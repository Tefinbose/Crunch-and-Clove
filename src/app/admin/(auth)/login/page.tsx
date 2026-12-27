import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth/session";
import AdminLoginForm from "@/components/admin/auth/AdminLoginForm";

export const metadata: Metadata = {
  title: "Admin Sign In | Crunch & Clove",
};

async function RedirectIfAuthenticated() {
  const user = await getCurrentUser();
  if (user?.role === UserRole.ADMIN) {
    redirect("/admin/dashboard");
  }
  return <AdminLoginForm />;
}

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F5EF] px-4 py-12 font-body">
      <Suspense
        fallback={
          <div className="h-96 w-full max-w-md animate-pulse rounded-2xl border border-[#E7E2D8] bg-white" />
        }
      >
        <RedirectIfAuthenticated />
      </Suspense>
    </main>
  );
}

