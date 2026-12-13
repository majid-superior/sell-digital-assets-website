// src/features/website/components/landing/TopWeeklyDownloads.tsx
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Icons } from "@/lib/icons/index.ts";
import { Skeleton } from "@/components/ui/index.ts";
import { assetService } from "@/services/v1/assetService.ts";
import { queryKeys } from "@/services/queryKeys.ts";
import { formatCurrency } from "@/utils/currency.ts";
import { resolveMediaUrl } from "@/utils/media.ts";
import type { DigitalAsset } from "@/types/asset.ts";

const TOP_WEEKLY_LIMIT = 6;

function resolveAssetThumbnail(asset: DigitalAsset): string {
  const mediaThumb = asset.media?.find(
    (m) => m.media_type === "thumbnail" && Boolean(m.url?.trim()),
  )?.url;
  const candidate =
    mediaThumb ||
    asset.thumbnail_url ||
    asset.thumbnailUrl ||
    asset.coverImageUrl ||
    asset.preview_url ||
    "";
  return resolveMediaUrl(candidate);
}

function resolveAssetPrice(asset: DigitalAsset): number {
  if (typeof asset.min_price === "number" && !Number.isNaN(asset.min_price)) {
    return asset.min_price;
  }
  if (Array.isArray(asset.tiers) && asset.tiers.length > 0) {
    return Math.min(...asset.tiers.map((t) => Number(t.price) || 0));
  }
  return Number(asset.price) || 0;
}

const AssetCoverPlaceholder: React.FC<{ label: string }> = ({ label }) => (
  <div
    className="w-full h-full relative flex items-center justify-center bg-surface-container-high overflow-hidden"
    aria-hidden="true"
  >
    <div className="absolute inset-0 bg-linear-to-br from-primary/20 via-surface-container to-secondary/20" />
    <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-primary/15 blur-2xl" />
    <div className="absolute -bottom-10 -left-10 w-36 h-36 rounded-full bg-secondary/15 blur-2xl" />
    <div className="relative flex flex-col items-center gap-2 text-on-surface-variant/60">
      <div className="w-12 h-12 rounded-2xl bg-surface/70 border border-outline-variant/30 flex items-center justify-center">
        <Icons.Package size={22} className="text-primary/80" />
      </div>
      <span className="text-[11px] font-semibold tracking-wide uppercase px-3 text-center truncate max-w-[180px]">
        {label}
      </span>
    </div>
  </div>
);

export const TopWeeklyDownloads: React.FC = () => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const { data: assets = [], isLoading } = useQuery<DigitalAsset[]>({
    queryKey: queryKeys.assets.topWeeklyDownloads(TOP_WEEKLY_LIMIT),
    queryFn: ({ signal }) => assetService.getTopWeeklyDownloads(TOP_WEEKLY_LIMIT, signal),
    staleTime: 1000 * 60 * 5,
  });

  if (!isLoading && assets.length === 0) {
    return null;
  }

  return (
    <section className="space-y-6 sm:space-y-8 py-8 sm:py-12 border-t border-outline-variant/20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <Icons.TrendingUp size={14} aria-hidden="true" />
            <span>Top Downloads This Week</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Most Downloaded Assets This Week
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant max-w-xl">
            Highest-downloaded digital assets across all categories over the last 7 days.
          </p>
        </div>

        <Link
          to="/explore?sort=popular"
          className="text-xs sm:text-sm font-semibold text-primary hover:underline flex items-center gap-1 shrink-0"
        >
          <span>All Popular Assets</span>
          <Icons.Next size={14} aria-hidden="true" />
        </Link>
      </div>

      {/* Top Weekly Assets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading
          ? Array.from({ length: TOP_WEEKLY_LIMIT }).map((_, idx) => (
              <div
                key={`weekly-download-skeleton-${idx}`}
                className="rounded-3xl overflow-hidden bg-surface border border-outline-variant/30 flex flex-col min-w-0"
              >
                <Skeleton className="aspect-video w-full rounded-none" />
                <div className="p-3.5 sm:p-5 flex-1 flex flex-col justify-between space-y-3 sm:space-y-4">
                  <div className="space-y-2">
                    <Skeleton className="h-3.5 w-full" />
                    <Skeleton className="h-3.5 w-3/4" />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Skeleton className="h-6 w-16 rounded-full" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton className="h-6 w-14 rounded-full" />
                  </div>
                  <div className="pt-2 border-t border-outline-variant/20 flex items-center justify-between">
                    <Skeleton className="h-3.5 w-28" />
                    <Skeleton className="h-3.5 w-20" />
                  </div>
                </div>
              </div>
            ))
          : assets.map((asset, index) => {
              const rank = index + 1;
              const coverUrl = resolveAssetThumbnail(asset);
              const showImage = Boolean(coverUrl) && !failedImages[asset.id];
              const assetHref = `/asset/${encodeURIComponent(asset.slug)}`;
              const price = resolveAssetPrice(asset);
              const weeklyDownloads = Number(asset.weekly_download_count ?? 0);
              const totalDownloads = Number(asset.download_count ?? 0);
              const displayTags = Array.isArray(asset.tags)
                ? asset.tags.map((t) => t.trim()).filter(Boolean).slice(0, 4)
                : [];

              return (
                <article
                  key={asset.id}
                  className="group rounded-3xl overflow-hidden bg-surface border border-outline-variant/30 hover:border-primary/50 transition-colors duration-150 shadow-xs hover:shadow-lg flex flex-col min-w-0"
                >
                  {/* Cover & Overlays */}
                  <div className="relative aspect-video w-full overflow-hidden bg-surface-container">
                    <Link to={assetHref} className="block w-full h-full">
                      {showImage ? (
                        <img
                          src={coverUrl}
                          alt={asset.title}
                          loading="lazy"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [asset.id]: true }))
                          }
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <AssetCoverPlaceholder
                          label={asset.category?.name || "Digital Asset"}
                        />
                      )}
                    </Link>

                    {/* Top badges: Rank + Category */}
                    <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 pointer-events-none">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold tracking-wide shadow-xs ${
                          rank === 1
                            ? "bg-primary text-on-primary"
                            : "bg-black/65 text-white border border-white/15 backdrop-blur-xs"
                        }`}
                      >
                        #{rank}
                      </span>

                      {asset.category?.slug && (
                        <Link
                          to={`/explore?category=${encodeURIComponent(asset.category.slug)}`}
                          className="pointer-events-auto px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-black/60 hover:bg-primary text-white border border-white/15 backdrop-blur-xs transition-colors truncate max-w-[65%]"
                        >
                          {asset.category.name}
                        </Link>
                      )}
                    </div>

                    {/* Bottom overlay: Title + Price */}
                    <Link
                      to={assetHref}
                      className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 via-black/45 to-transparent flex items-end justify-between gap-2 p-4 sm:p-5 pt-10"
                    >
                      <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight drop-shadow-xs line-clamp-1 min-w-0">
                        {asset.title}
                      </h3>
                      <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/15 text-white border border-white/20 backdrop-blur-xs">
                        {price <= 0 ? "Free" : formatCurrency(price)}
                      </span>
                    </Link>
                  </div>

                  {/* Body: Description, Tags, Download Stat & Link */}
                  <div className="p-3.5 sm:p-5 flex-1 flex flex-col justify-between space-y-3 sm:space-y-4 min-w-0">
                    <p className="text-xs text-on-surface-variant line-clamp-2">
                      {asset.short_description || "Ready-to-use digital asset package."}
                    </p>

                    {displayTags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {displayTags.map((tag) => (
                          <Link
                            key={tag}
                            to={`/explore?q=${encodeURIComponent(tag)}`}
                            className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-surface-container hover:bg-primary hover:text-on-primary text-on-surface-variant transition-colors border border-outline-variant/20 max-w-full truncate"
                          >
                            #{tag}
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* Footer: Weekly Downloads + CTA */}
                    <div className="pt-2 border-t border-outline-variant/20 flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant min-w-0">
                        <Icons.Download
                          size={13}
                          className="text-primary shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">
                          {weeklyDownloads > 0
                            ? `${weeklyDownloads.toLocaleString()} ${
                                weeklyDownloads === 1 ? "download" : "downloads"
                              } this week`
                            : `${totalDownloads.toLocaleString()} ${
                                totalDownloads === 1 ? "download" : "downloads"
                              }`}
                        </span>
                      </div>

                      <Link
                        to={assetHref}
                        className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 shrink-0"
                      >
                        <span>View Asset</span>
                        <Icons.Next size={13} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
      </div>
    </section>
  );
};

export default TopWeeklyDownloads;
