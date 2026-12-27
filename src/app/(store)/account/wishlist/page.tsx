import type { Metadata } from "next";
import WishlistPageClient from "@/components/store/WishlistPageClient";

export const metadata: Metadata = {
  title: "Wishlist | Crunch & Clove",
  description: "Your saved Crunch & Clove cashew favourites.",
};

export default function WishlistPage() {
  return <WishlistPageClient />;
}

