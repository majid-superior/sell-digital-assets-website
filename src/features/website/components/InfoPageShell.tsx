// src/features/website/components/InfoPageShell.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Icons } from "@/lib/icons/index.ts";
import { Badge, Card } from "@/components/ui/index.ts";
import { useOrganization } from "@/hooks/useOrganization.ts";

export interface InfoPageSectionLink {
  id: string;
  label: string;
}

export interface RelatedPageLink {
  label: string;
  href: string;
}

export interface InfoPageShellProps {
  badgeLabel: string;
  badgeIcon?: React.ReactNode;
  secondaryBadge?: string;
  lastUpdated?: string;
  title: string;
  subtitle: string;
  toc?: InfoPageSectionLink[];
  relatedLinks?: RelatedPageLink[];
  showLegalNotice?: boolean;
  children: React.ReactNode;
}

export const InfoPageShell: React.FC<InfoPageShellProps> = ({
  badgeLabel,
  badgeIcon,
  secondaryBadge,
  lastUpdated = "December 2026",
  title,
  subtitle,
  toc,
  relatedLinks,
  showLegalNotice = false,
  children,
}) => {
  const { organization } = useOrganization();
  const brandName = organization?.shortName ?? organization?.name ?? "AssetDrop";
  const supportEmail = organization?.supportEmail ?? "support@selldigitalassets.com";

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 space-y-8 sm:space-y-10 min-w-0">
      {/* Page Header */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary" size="sm" className="inline-flex items-center gap-1.5">
            {badgeIcon ?? <Icons.FileText size={13} />}
            <span>{badgeLabel}</span>
          </Badge>
          {secondaryBadge && (
            <Badge variant="outline" size="sm">
              {secondaryBadge}
            </Badge>
          )}
          <span className="text-xs text-on-surface-variant font-mono">
            Last updated: {lastUpdated}
          </span>
        </div>

        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-on-surface leading-tight break-words">
          {title}
        </h1>

        <p className="text-sm sm:text-base lg:text-lg text-on-surface-variant leading-relaxed max-w-3xl">
          {subtitle}
        </p>
      </header>

      {/* Optional Quick Jump Table of Contents */}
      {toc && toc.length > 0 && (
        <nav
          aria-label="Page sections"
          className="p-4 sm:p-5 rounded-2xl bg-surface-container/40 border border-outline-variant/30 space-y-2.5"
        >
          <div className="text-xs font-bold uppercase tracking-wider text-on-surface-variant flex items-center gap-1.5">
            <Icons.Layers size={14} className="text-primary shrink-0" />
            <span>On this page</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {toc.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-surface border border-outline-variant/30 text-on-surface-variant hover:text-primary hover:border-primary/40 transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>
      )}

      {/* Main Content */}
      <div className="space-y-8 sm:space-y-10 min-w-0">{children}</div>

      {/* Optional Legal Notice Banner */}
      {showLegalNotice && (
        <Card className="p-4 sm:p-6 rounded-2xl bg-surface-container/40 border border-outline-variant/30">
          <div className="flex items-start gap-3">
            <Icons.Security size={20} className="text-primary shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm text-on-surface-variant min-w-0">
              <p className="font-semibold text-on-surface">
                Compliance, Legal Inquiries &amp; Official Notices
              </p>
              <p className="leading-relaxed">
                This document forms part of the binding legal framework governing {brandName}{" "}
                Marketplace. For formal legal notices, enterprise custom agreements, DMCA takedown
                filings, or regulatory requests, contact our compliance desk at{" "}
                <a
                  href={`mailto:${supportEmail}`}
                  className="text-primary hover:underline font-semibold break-all"
                >
                  {supportEmail}
                </a>
                .
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Footer Navigation */}
      <div className="pt-6 border-t border-outline-variant/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center justify-center sm:justify-start gap-2 px-4 py-2.5 rounded-xl border border-outline-variant/40 hover:bg-surface-container text-xs font-semibold text-on-surface transition-colors"
        >
          <Icons.Back size={14} />
          <span>Return to Marketplace</span>
        </Link>

        {relatedLinks && relatedLinks.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            {relatedLinks.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <span>{item.label}</span>
                <Icons.ChevronRight size={14} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default InfoPageShell;
