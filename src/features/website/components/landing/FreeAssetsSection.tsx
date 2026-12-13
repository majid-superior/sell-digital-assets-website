// src/features/website/components/landing/FreeAssetsSection.tsx
import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AssetCard } from "@/components/common/AssetCard.tsx";
import { Skeleton } from "@/components/ui/index.ts";
import { Icons } from "@/lib/icons/index.ts";
import { assetService } from "@/services/v1/assetService.ts";
import { queryKeys } from "@/services/queryKeys.ts";

const FREE_ASSETS_LIMIT = 4;

export const FreeAssetsSection: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.assets.list({
      priceMax: 0,
      sort: "popular",
      limit: FREE_ASSETS_LIMIT,
      page: 1,
    }),
    queryFn: () =>
      assetService.getAssets({
        priceMax: 0,
        sort: "popular",
        limit: FREE_ASSETS_LIMIT,
        page: 1,
      }),
    staleTime: 1000 * 60 * 5,
  });

  const freeAssets = data?.items ?? [];

  // Hide cleanly if no free assets are currently published
  if (!isLoading && freeAssets.length === 0) {
    return null;
  }

  return (
    <section className="py-8 sm:py-12 border-t border-outline-variant/20">
      <div className="rounded-3xl bg-surface-container/60 border border-primary/20 p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/15 text-primary text-xs font-bold uppercase tracking-wider">
              <Icons.Download size={13} aria-hidden="true" />
              <span>Free Goods</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
              Free Digital Assets
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant max-w-xl">
              Try production-ready packs from our creators at zero cost—sign in and download instantly.
            </p>
          </div>

          <Link
            to="/explore?priceMax=0"
            className="text-xs sm:text-sm font-semibold text-primary hover:underline flex items-center gap-1 shrink-0"
          >
            <span>Browse All Free</span>
            <Icons.Next size={14} aria-hidden="true" />
          </Link>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {isLoading
            ? Array.from({ length: FREE_ASSETS_LIMIT }).map((_, idx) => (
                <div
                  key={`free-asset-skeleton-${idx}`}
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
            : freeAssets.map((asset) => <AssetCard key={asset.id} asset={asset} />)}
        </div>
      </div>
    </section>
  );
};

export default FreeAssetsSection;
