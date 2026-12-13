// src/features/website/components/landing/FeaturedCreatorsSection.tsx
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Icons } from "@/lib/icons/index.ts";
import { Skeleton } from "@/components/ui/index.ts";
import { assetService, type FeaturedCreator } from "@/services/v1/assetService.ts";
import { queryKeys } from "@/services/queryKeys.ts";
import { resolveMediaUrl } from "@/utils/media.ts";

const FEATURED_CREATORS_LIMIT = 4;

function getCreatorInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "CR"
  );
}

export const FeaturedCreatorsSection: React.FC = () => {
  const [failedBanners, setFailedBanners] = useState<Record<string, boolean>>({});

  const { data: creators = [], isLoading } = useQuery<FeaturedCreator[]>({
    queryKey: queryKeys.assets.featuredCreators(FEATURED_CREATORS_LIMIT),
    queryFn: ({ signal }) =>
      assetService.getFeaturedCreators(FEATURED_CREATORS_LIMIT, signal),
    staleTime: 1000 * 60 * 10,
  });

  if (!isLoading && creators.length === 0) {
    return null;
  }

  return (
    <section className="space-y-6 sm:space-y-8 py-8 sm:py-12 border-t border-outline-variant/20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <Icons.Sell size={14} aria-hidden="true" />
            <span>Top Studios</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Featured Creators
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant max-w-xl">
            Explore verified independent studios and creators publishing top-performing digital assets.
          </p>
        </div>

        <Link
          to="/become-a-creator"
          className="text-xs sm:text-sm font-semibold text-primary hover:underline flex items-center gap-1 shrink-0"
        >
          <span>Become a Creator</span>
          <Icons.Next size={14} aria-hidden="true" />
        </Link>
      </div>

      {/* Creators Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {isLoading
          ? Array.from({ length: FEATURED_CREATORS_LIMIT }).map((_, idx) => (
              <div
                key={`featured-creator-skeleton-${idx}`}
                className="rounded-3xl overflow-hidden bg-surface border border-outline-variant/30 flex flex-col min-w-0"
              >
                <Skeleton className="h-24 w-full rounded-none" />
                <div className="p-4 sm:p-5 space-y-3">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-4/5" />
                  <div className="pt-2 border-t border-outline-variant/20 flex justify-between">
                    <Skeleton className="h-3.5 w-20" />
                    <Skeleton className="h-3.5 w-20" />
                  </div>
                </div>
              </div>
            ))
          : creators.map((creator) => {
              const bannerUrl = resolveMediaUrl(creator.bannerUrl);
              const showBanner = Boolean(bannerUrl) && !failedBanners[creator.id];
              const initials = getCreatorInitials(creator.title || creator.creatorName);

              return (
                <Link
                  key={creator.id}
                  to={`/${encodeURIComponent(creator.url)}`}
                  className="group rounded-3xl overflow-hidden bg-surface border border-outline-variant/30 hover:border-primary/50 transition-colors duration-150 shadow-xs hover:shadow-lg flex flex-col min-w-0"
                >
                  {/* Storefront Banner or Local Gradient Placeholder */}
                  <div className="relative h-24 w-full overflow-hidden bg-surface-container-high">
                    {showBanner ? (
                      <img
                        src={bannerUrl}
                        alt={creator.title}
                        loading="lazy"
                        onError={() =>
                          setFailedBanners((prev) => ({ ...prev, [creator.id]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className="w-full h-full bg-linear-to-br from-primary/20 via-surface-container to-secondary/20"
                        aria-hidden="true"
                      />
                    )}
                    <div className="absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-transparent" />
                  </div>

                  {/* Creator Info */}
                  <div className="p-3.5 sm:p-5 flex-1 flex flex-col justify-between space-y-3 min-w-0">
                    <div className="space-y-2 min-w-0">
                      <div className="flex items-center gap-3 min-w-0 -mt-9 relative z-10">
                        <div className="w-11 h-11 rounded-2xl bg-surface border-2 border-surface shadow-sm flex items-center justify-center shrink-0">
                          <span className="w-full h-full rounded-xl bg-primary/15 text-primary text-xs font-extrabold flex items-center justify-center">
                            {initials}
                          </span>
                        </div>
                        <div className="min-w-0 pt-4">
                          <h3 className="text-sm font-extrabold text-on-surface truncate group-hover:text-primary transition-colors">
                            {creator.title}
                          </h3>
                          <p className="text-[11px] text-on-surface-variant truncate">
                            @{creator.url}
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-on-surface-variant line-clamp-2">
                        {creator.description ||
                          `Digital assets and creative resources by ${creator.creatorName}.`}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-outline-variant/20 flex items-center justify-between gap-2 text-[11px] font-semibold text-on-surface-variant">
                      <span className="inline-flex items-center gap-1 truncate">
                        <Icons.Package size={12} className="text-primary shrink-0" aria-hidden="true" />
                        {creator.publishedAssetCount}{" "}
                        {creator.publishedAssetCount === 1 ? "asset" : "assets"}
                      </span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <Icons.Download size={12} className="text-primary shrink-0" aria-hidden="true" />
                        {creator.totalDownloads.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
      </div>
    </section>
  );
};

export default FeaturedCreatorsSection;
