import type { Metadata } from "next";
import { Suspense } from "react";
import CustomerOrderDetailClient from "@/components/store/CustomerOrderDetailClient";

export const metadata: Metadata = {
  title: "Order Details | Crunch & Clove",
};

async function OrderDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CustomerOrderDetailClient orderId={id} />;
}

export default function CustomerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <section className="min-h-[75vh] bg-[#F7F5EF] px-5 py-16 sm:px-8 lg:px-16">
          <div className="mx-auto max-w-[1000px] h-72 animate-pulse rounded-3xl bg-white" />
        </section>
      }
    >
      <OrderDetailLoader params={params} />
    </Suspense>
  );
}
