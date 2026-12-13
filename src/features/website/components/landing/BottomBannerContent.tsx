// src/features/website/components/landing/BottomBannerContent.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Icons } from "@/lib/icons/index.ts";
import { Button, Badge } from "@/components/ui/index.ts";
import {
  isSafeBannerHref,
  type BottomBannerConfig,
} from "@/services/v1/bottomBannerService.ts";

export interface BottomBannerContentProps {
  config: BottomBannerConfig;
}

const ActionLink: React.FC<{
  href: string;
  children: React.ReactNode;
}> = ({ href, children }) => {
  const safeHref = isSafeBannerHref(href) ? href.trim() : "/explore";
  if (safeHref.startsWith("/")) {
    return <Link to={safeHref}>{children}</Link>;
  }
  return (
    <a href={safeHref} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
};

export const BottomBannerContent: React.FC<BottomBannerContentProps> = ({
  config,
}) => {
  const freeAssets = config.freeAssets ?? [];
  const primaryHref =
    config.primaryCtaUrl?.trim() ||
    (freeAssets.length === 1 ? `/asset/${freeAssets[0].slug}` : "/explore");
  const secondaryHref = config.secondaryCtaUrl?.trim() || "/explore";

  return (
    <section className="my-10 sm:my-16 lg:my-20">
      <div className="relative rounded-3xl overflow-hidden bg-linear-to-r from-primary-container/25 via-surface-container-high to-tertiary-container/25 border border-outline-variant/40 shadow-xl p-6 sm:p-12 lg:p-16 text-center">
        {/* Ambient Decorative Lighting */}
        <div
          aria-hidden="true"
          className="absolute -top-20 left-1/4 w-72 h-72 rounded-full bg-primary/20 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-20 right-1/4 w-72 h-72 rounded-full bg-tertiary/20 blur-3xl pointer-events-none"
        />

        <div className="max-w-4xl mx-auto space-y-6 relative z-10">
          {config.badgeText && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
              <Icons.Magic size={14} />
              <span>{config.badgeText}</span>
            </div>
          )}

          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-on-surface text-balance">
            {config.title}
          </h2>

          {config.subtitle && (
            <p className="text-sm sm:text-base lg:text-lg text-on-surface-variant max-w-2xl mx-auto text-balance leading-relaxed">
              {config.subtitle}
            </p>
          )}

          {/* Configured Free Assets Showcase */}
          {freeAssets.length > 0 && (
            <div className="pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 text-left">
                {freeAssets.map((asset) => (
                  <Link
                    key={asset.id}
                    to={`/asset/${asset.slug}`}
                    className="group flex items-center gap-3 p-3 rounded-2xl bg-surface/85 hover:bg-surface border border-outline-variant/40 hover:border-primary/50 transition-colors min-w-0 shadow-xs"
                  >
                    {asset.thumbnailUrl ? (
                      <img
                        src={asset.thumbnailUrl}
                        alt={asset.title}
                        loading="lazy"
                        className="w-14 h-14 rounded-xl object-cover shrink-0 bg-surface-container-high"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Icons.Package size={22} />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <Badge variant="success" size="sm" className="text-[10px]">
                          Free
                        </Badge>
                        <span className="text-[11px] text-on-surface-variant truncate">
                          {asset.categoryName}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors truncate">
                        {asset.title}
                      </p>
                    </div>
                    <Icons.Next
                      size={16}
                      className="text-on-surface-variant group-hover:text-primary shrink-0 transition-colors"
                    />
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {config.primaryCtaLabel && (
              <ActionLink href={primaryHref}>
                <Button
                  variant="primary"
                  size="lg"
                  className="rounded-full px-8 font-bold shadow-md text-sm sm:text-base"
                >
                  {config.primaryCtaLabel}
                </Button>
              </ActionLink>
            )}

            {config.showSecondaryCta && config.secondaryCtaLabel && (
              <ActionLink href={secondaryHref}>
                <Button
                  variant="outline"
                  size="lg"
                  rightIcon={<Icons.Next size={16} />}
                  className="rounded-full px-8 text-sm sm:text-base"
                >
                  {config.secondaryCtaLabel}
                </Button>
              </ActionLink>
            )}
          </div>

          {/* Dynamic Highlights */}
          {config.highlights.length > 0 && (
            <div className="pt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-on-surface-variant">
              {config.highlights.map((bullet, idx) => (
                <span key={idx} className="flex items-center gap-1.5">
                  <Icons.Check size={14} className="text-primary shrink-0" />
                  <span>{bullet}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default BottomBannerContent;
