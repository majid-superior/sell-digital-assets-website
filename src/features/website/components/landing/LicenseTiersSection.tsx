// src/features/website/components/landing/LicenseTiersSection.tsx
import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Icons } from "@/lib/icons/index.ts";
import { Skeleton } from "@/components/ui/index.ts";
import { assetService, type PublicLicenseTier } from "@/services/v1/assetService.ts";
import { queryKeys } from "@/services/queryKeys.ts";

export const LicenseTiersSection: React.FC = () => {
  const { data: tiers = [], isLoading } = useQuery<PublicLicenseTier[]>({
    queryKey: queryKeys.assets.licenseTiers(),
    queryFn: ({ signal }) => assetService.getLicenseTiers(signal),
    staleTime: 1000 * 60 * 30,
  });

  if (!isLoading && tiers.length === 0) {
    return null;
  }

  return (
    <section className="space-y-6 sm:space-y-8 py-8 sm:py-12 border-t border-outline-variant/20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <Icons.Shield size={14} aria-hidden="true" />
            <span>Simple Commercial Licensing</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Clear License Tiers for Every Project
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant max-w-xl">
            Every asset supports transparent one-time licensing—pick the tier that matches your project scope with zero hidden royalties.
          </p>
        </div>

        <Link
          to="/licenses"
          className="text-xs sm:text-sm font-semibold text-primary hover:underline flex items-center gap-1 shrink-0"
        >
          <span>Full License Agreement</span>
          <Icons.Next size={14} aria-hidden="true" />
        </Link>
      </div>

      {/* License Tier Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
        {isLoading
          ? Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={`license-tier-skeleton-${idx}`}
                className="rounded-3xl bg-surface border border-outline-variant/30 p-4 sm:p-6 space-y-4 min-w-0"
              >
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <div className="pt-3 border-t border-outline-variant/20 space-y-2">
                  <Skeleton className="h-3.5 w-2/3" />
                  <Skeleton className="h-3.5 w-1/2" />
                </div>
              </div>
            ))
          : tiers.map((tier) => {
              const isHighlighted = tier.tier_type === "commercial";
              return (
                <div
                  key={tier.tier_type}
                  className={`rounded-3xl p-4 sm:p-6 flex flex-col justify-between space-y-4 min-w-0 transition-colors duration-150 ${
                    isHighlighted
                      ? "bg-surface border-2 border-primary/60 shadow-md"
                      : "bg-surface border border-outline-variant/30 shadow-2xs"
                  }`}
                >
                  <div className="space-y-3 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-primary">
                        {tier.tier_type}
                      </span>
                      {isHighlighted && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary/15 text-primary">
                          Most Popular
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg sm:text-xl font-extrabold text-on-surface tracking-tight">
                      {tier.name}
                    </h3>

                    {tier.description && (
                      <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                        {tier.description}
                      </p>
                    )}

                    {tier.license_terms_summary && (
                      <p className="text-xs text-on-surface-variant/90 bg-surface-container rounded-2xl p-3 border border-outline-variant/20 leading-relaxed">
                        {tier.license_terms_summary}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-outline-variant/20 flex items-center justify-between gap-2 text-xs font-semibold text-on-surface-variant">
                    <span className="inline-flex items-center gap-1.5">
                      <Icons.Check size={14} className="text-primary shrink-0" aria-hidden="true" />
                      <span>
                        {tier.max_activations > 1
                          ? `Up to ${tier.max_activations} activations`
                          : "1 project activation"}
                      </span>
                    </span>
                    <Link
                      to="/explore"
                      className="text-primary hover:underline inline-flex items-center gap-1 shrink-0"
                    >
                      <span>Browse</span>
                      <Icons.Next size={12} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })}
      </div>
    </section>
  );
};

export default LicenseTiersSection;
