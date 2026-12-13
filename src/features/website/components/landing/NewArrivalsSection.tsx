// src/features/website/components/landing/NewArrivalsSection.tsx
import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AssetCard } from "@/components/common/AssetCard.tsx";
import { Skeleton } from "@/components/ui/index.ts";
import { Icons } from "@/lib/icons/index.ts";
import { assetService } from "@/services/v1/assetService.ts";
import { queryKeys } from "@/services/queryKeys.ts";

const NEW_ARRIVALS_LIMIT = 8;

export const NewArrivalsSection: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.assets.list({ sort: "newest", limit: NEW_ARRIVALS_LIMIT, page: 1 }),
    queryFn: () => assetService.getAssets({ sort: "newest", limit: NEW_ARRIVALS_LIMIT, page: 1 }),
    staleTime: 1000 * 60 * 3,
  });

  const assets = data?.items ?? [];

  if (!isLoading && assets.length === 0) {
    return null;
  }

  return (
    <section className="space-y-6 sm:space-y-8 py-8 sm:py-12 border-t border-outline-variant/20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <Icons.Sparkles size={14} aria-hidden="true" />
            <span>Fresh Drops</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            New Arrivals
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant max-w-xl">
            Just-published digital assets from independent creators across every category.
          </p>
        </div>

        <Link
          to="/explore?sort=newest"
          className="text-xs sm:text-sm font-semibold text-primary hover:underline flex items-center gap-1 shrink-0"
        >
          <span>Explore All New</span>
          <Icons.Next size={14} aria-hidden="true" />
        </Link>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {isLoading
          ? Array.from({ length: NEW_ARRIVALS_LIMIT }).map((_, idx) => (
              <div
                key={`new-arrival-skeleton-${idx}`}
                className="rounded-2xl overflow-hidden bg-surface border border-outline-variant/30 flex flex-col min-w-0"
              >
                <Skeleton className="aspect-16/10 w-full rounded-none" />
                <div className="p-3.5 sm:p-5 space-y-3">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-full" />
                  <div className="flex items-center justify-between pt-2">
                    <Skeleton className="h-3.5 w-20" />
                    <Skeleton className="h-5 w-14 rounded-full" />
                  </div>
                </div>
              </div>
            ))
          : assets.map((asset) => <AssetCard key={asset.id} asset={asset} />)}
      </div>
    </section>
  );
};

export default NewArrivalsSection;
