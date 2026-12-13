// src/features/website/components/landing/MarketplaceStatsBar.tsx
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Icons } from "@/lib/icons/index.ts";
import { Skeleton } from "@/components/ui/index.ts";
import { assetService, type MarketplaceStats } from "@/services/v1/assetService.ts";
import { queryKeys } from "@/services/queryKeys.ts";

export const MarketplaceStatsBar: React.FC = () => {
  const { data: stats, isLoading, isError } = useQuery<MarketplaceStats>({
    queryKey: queryKeys.assets.marketplaceStats(),
    queryFn: ({ signal }) => assetService.getMarketplaceStats(signal),
    staleTime: 1000 * 60 * 10,
  });

  if (isError) {
    return null;
  }

  const metrics = [
    {
      id: "published-assets",
      label: "Published Assets",
      value: stats?.publishedAssets ?? 0,
      icon: Icons.Package,
    },
    {
      id: "verified-creators",
      label: "Active Creators",
      value: stats?.activeCreators ?? 0,
      icon: Icons.Sell,
    },
    {
      id: "total-downloads",
      label: "Total Downloads",
      value: stats?.totalDownloads ?? 0,
      icon: Icons.Download,
    },
    {
      id: "active-categories",
      label: "Creative Categories",
      value: stats?.activeCategories ?? 0,
      icon: Icons.Layers,
    },
  ];

  return (
    <section aria-label="Marketplace statistics" className="py-2">
      <div className="rounded-3xl bg-surface border border-outline-variant/30 p-4 sm:p-6 shadow-2xs">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {metrics.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="flex items-center gap-3 sm:gap-4 min-w-0"
              >
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                  <Icon size={20} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  {isLoading ? (
                    <Skeleton className="h-6 sm:h-7 w-16 mb-1" />
                  ) : (
                    <p className="text-xl sm:text-2xl font-black tracking-tight text-on-surface truncate">
                      {item.value.toLocaleString()}
                    </p>
                  )}
                  <p className="text-[11px] sm:text-xs font-medium text-on-surface-variant truncate">
                    {item.label}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default MarketplaceStatsBar;
