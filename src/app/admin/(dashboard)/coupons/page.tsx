import type { Metadata } from "next";
import CouponsClient from "@/components/admin/coupons/CouponsClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Coupons & Offers | Crunch & Clove Admin",
};

export default function AdminCouponsPage() {
  return <CouponsClient />;
}
