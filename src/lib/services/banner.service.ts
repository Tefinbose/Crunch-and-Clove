import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";
import { CONTENT_CACHE_TAGS, invalidateBannersCache } from "@/lib/cache/content-cache";
import { logAdminActivity } from "@/lib/services/activity.service";

export type StorefrontBannerDTO = {
  id: string;
  eyebrow: string;
  titleTop: string;
  titleAccent: string;
  subtitle: string;
  image: string;
  mobileImage: string;
  buttonText: string;
  buttonLink: string;
  tag: string;
  badgeTitle: string;
  badgeSub: string;
  accentColor: string;
  startsAt: string | null;
  expiresAt: string | null;
  sortOrder: number;
};

export type AdminBannerDTO = {
  id: string;
  eyebrow: string | null;
  title: string;
  subtitle: string | null;
  image: string;
  mobileImage: string | null;
  buttonText: string | null;
  buttonLink: string | null;
  tag: string | null;
  badgeTitle: string | null;
  badgeSub: string | null;
  accentColor: string | null;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

function splitBannerTitle(title: string): { titleTop: string; titleAccent: string } {
  const lines = title
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length >= 2) {
    return {
      titleTop: lines[0],
      titleAccent: lines.slice(1).join(" "),
    };
  }
  const single = lines[0] ?? title.trim();
  const words = single.split(/\s+/);
  if (words.length >= 3) {
    return {
      titleTop: words.slice(0, -2).join(" "),
      titleAccent: words.slice(-2).join(" "),
    };
  }
  return {
    titleTop: single,
    titleAccent: "",
  };
}

function mapAdminBanner(b: {
  id: string;
  eyebrow: string | null;
  title: string;
  subtitle: string | null;
  image: string;
  mobileImage: string | null;
  buttonText: string | null;
  buttonLink: string | null;
  tag: string | null;
  badgeTitle: string | null;
  badgeSub: string | null;
  accentColor: string | null;
  startsAt: Date | null;
  expiresAt: Date | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}): AdminBannerDTO {
  return {
    ...b,
    startsAt: b.startsAt ? b.startsAt.toISOString() : null,
    expiresAt: b.expiresAt ? b.expiresAt.toISOString() : null,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
  };
}

  function mapStorefrontBanner(row: {
    id: string;
    eyebrow: string | null;
    title: string;
    subtitle: string | null;
    image: string;
    mobileImage: string | null;
    buttonText: string | null;
    buttonLink: string | null;
    tag: string | null;
    badgeTitle: string | null;
    badgeSub: string | null;
    accentColor: string | null;
    startsAt: Date | null;
    expiresAt: Date | null;
    sortOrder: number;
  }): StorefrontBannerDTO {
    const { titleTop, titleAccent } = splitBannerTitle(row.title);
    return {
      id: row.id,
      eyebrow: row.eyebrow || "Curated by Elite Bazaar",
      titleTop,
      titleAccent,
      subtitle: row.subtitle || "",
      image: row.image,
      mobileImage: row.mobileImage || row.image,
      buttonText: row.buttonText || "Explore Collection",
      buttonLink: row.buttonLink || "/shop",
      tag: row.tag || "Signature",
      badgeTitle: row.badgeTitle || "Crunch & Clove",
      badgeSub: row.badgeSub || "Small-Batch Cashews",
      accentColor: row.accentColor || "#D4AF37",
      startsAt: row.startsAt ? row.startsAt.toISOString() : null,
      expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
      sortOrder: row.sortOrder,
    };
  }

  export async function getLiveActiveStorefrontBanners(): Promise<{
    banners: StorefrontBannerDTO[];
    nextTransitionAt: string | null;
  }> {
    const now = new Date();
      const activeRows = await prisma.banner.findMany({
        where: {
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      });

      const currentlyVisible = activeRows.filter(
        (b) => !b.startsAt || b.startsAt <= now,
      );

      let earliestTransitionMs: number | null = null;
      for(const row of activeRows) {
        if (row.startsAt && row.startsAt > now) {
          const ms = row.startsAt.getTime();
          if (earliestTransitionMs === null || ms < earliestTransitionMs) {
            earliestTransitionMs = ms;
          }
        }
        if (row.expiresAt && row.expiresAt > now) {
          const ms = row.expiresAt.getTime();
          if (earliestTransitionMs === null || ms < earliestTransitionMs) {
            earliestTransitionMs = ms;
          }
        }
      }

  return {
        banners: currentlyVisible.map(mapStorefrontBanner),
        nextTransitionAt:
          earliestTransitionMs !== null
            ? new Date(earliestTransitionMs).toISOString()
            : null,
      };
    }

export async function getCachedHeroBannersSnapshot(): Promise<{
      banners: StorefrontBannerDTO[];
      nextTransitionAt: string | null;
    }> {
      "use cache";
      cacheLife("minutes");
      cacheTag(CONTENT_CACHE_TAGS.banners);
      return getLiveActiveStorefrontBanners();
    }

    export async function getActiveStorefrontBanners(): Promise<StorefrontBannerDTO[]> {
      "use cache";
      cacheLife("minutes");
      cacheTag(CONTENT_CACHE_TAGS.banners);
      const snapshot = await getLiveActiveStorefrontBanners();
      return snapshot.banners;
    }

    export async function listAdminBanners(): Promise<AdminBannerDTO[]> {
      const rows = await prisma.banner.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      });
      return rows.map(mapAdminBanner);
    }

    export async function createAdminBanner(
      input: {
        eyebrow?: string | null;
        title: string;
        subtitle?: string | null;
        image: string;
        mobileImage?: string | null;
        buttonText?: string | null;
        buttonLink?: string | null;
        tag?: string | null;
        badgeTitle?: string | null;
        badgeSub?: string | null;
        accentColor?: string | null;
        startsAt?: Date | null;
        expiresAt?: Date | null;
        isActive?: boolean;
        sortOrder?: number;
      },
      adminId: string,
      ipAddress?: string | null,
    ): Promise<AdminBannerDTO> {
      const maxOrder = await prisma.banner.aggregate({
        _max: { sortOrder: true },
      });

      const banner = await prisma.banner.create({
        data: {
          eyebrow: input.eyebrow ?? null,
          title: input.title,
          subtitle: input.subtitle ?? null,
          image: input.image,
          mobileImage: input.mobileImage ?? null,
          buttonText: input.buttonText ?? null,
          buttonLink: input.buttonLink ?? "/shop",
          tag: input.tag ?? null,
          badgeTitle: input.badgeTitle ?? null,
          badgeSub: input.badgeSub ?? null,
          accentColor: input.accentColor ?? "#D4AF37",
          startsAt: input.startsAt ?? null,
          expiresAt: input.expiresAt ?? null,
          isActive: input.isActive ?? true,
          sortOrder: input.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
        },
      });

      await logAdminActivity({
        adminId,
        action: "CREATE_BANNER",
        resource: "Banner",
        resourceId: banner.id,
        metadata: { title: banner.title, isActive: banner.isActive },
        ipAddress,
      });

      invalidateBannersCache();
      return mapAdminBanner(banner);
    }

    export async function updateAdminBanner(
      id: string,
      input: {
        eyebrow?: string | null;
        title?: string;
        subtitle?: string | null;
        image?: string;
        mobileImage?: string | null;
        buttonText?: string | null;
        buttonLink?: string | null;
        tag?: string | null;
        badgeTitle?: string | null;
        badgeSub?: string | null;
        accentColor?: string | null;
        startsAt?: Date | null;
        expiresAt?: Date | null;
        isActive?: boolean;
        sortOrder?: number;
      },
      adminId: string,
      ipAddress?: string | null,
    ): Promise<AdminBannerDTO> {
      const existing = await prisma.banner.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError("NOT_FOUND", "Banner not found", 404);
      }

      const nextStarts = input.startsAt !== undefined ? input.startsAt : existing.startsAt;
      const nextExpires = input.expiresAt !== undefined ? input.expiresAt : existing.expiresAt;
      if (nextStarts && nextExpires && nextExpires <= nextStarts) {
        throw new AppError(
          "VALIDATION_ERROR",
          "End date must be after start date",
          400,
        );
      }

      const updated = await prisma.banner.update({
        where: { id },
        data: {
          ...(input.eyebrow !== undefined ? { eyebrow: input.eyebrow } : {}),
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.subtitle !== undefined ? { subtitle: input.subtitle } : {}),
          ...(input.image !== undefined ? { image: input.image } : {}),
          ...(input.mobileImage !== undefined ? { mobileImage: input.mobileImage } : {}),
          ...(input.buttonText !== undefined ? { buttonText: input.buttonText } : {}),
          ...(input.buttonLink !== undefined ? { buttonLink: input.buttonLink } : {}),
          ...(input.tag !== undefined ? { tag: input.tag } : {}),
          ...(input.badgeTitle !== undefined ? { badgeTitle: input.badgeTitle } : {}),
          ...(input.badgeSub !== undefined ? { badgeSub: input.badgeSub } : {}),
          ...(input.accentColor !== undefined ? { accentColor: input.accentColor } : {}),
          ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
          ...(input.expiresAt !== undefined ? { expiresAt: input.expiresAt } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        },
      });

      await logAdminActivity({
        adminId,
        action: "UPDATE_BANNER",
        resource: "Banner",
        resourceId: updated.id,
        metadata: { title: updated.title, isActive: updated.isActive },
        ipAddress,
      });

      invalidateBannersCache();
      return mapAdminBanner(updated);
    }

    export async function deleteAdminBanner(
      id: string,
      adminId: string,
      ipAddress?: string | null,
    ) {
      const existing = await prisma.banner.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError("NOT_FOUND", "Banner not found", 404);
      }

      await prisma.banner.delete({ where: { id } });

      await logAdminActivity({
        adminId,
        action: "DELETE_BANNER",
        resource: "Banner",
        resourceId: id,
        metadata: { title: existing.title },
        ipAddress,
      });

      invalidateBannersCache();
      return { deleted: true, id };
    }

    export async function reorderAdminBanners(
      orderedIds: string[],
      adminId: string,
      ipAddress?: string | null,
    ): Promise<AdminBannerDTO[]> {
      await prisma.$transaction(
        orderedIds.map((id, index) =>
          prisma.banner.updateMany({
            where: { id },
            data: { sortOrder: index + 1 },
          }),
        ),
      );

      await logAdminActivity({
        adminId,
        action: "REORDER_BANNERS",
        resource: "Banner",
        metadata: { orderedIds },
        ipAddress,
      });

      invalidateBannersCache();
      return listAdminBanners();
    }

