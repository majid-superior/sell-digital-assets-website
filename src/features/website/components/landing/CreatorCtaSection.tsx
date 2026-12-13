// src/features/website/components/landing/CreatorCtaSection.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Icons } from "@/lib/icons/index.ts";

const CREATOR_PERKS = [
  "Fast multipart uploads up to 500 MB per package",
  "Flexible Personal, Commercial & Extended tier pricing",
  "Custom public storefront URL & live download analytics",
];

export const CreatorCtaSection: React.FC = () => {
  return (
    <section className="py-8 sm:py-12 border-t border-outline-variant/20">
      <div className="relative overflow-hidden rounded-3xl bg-surface border border-primary/30 p-5 sm:p-8 lg:p-10 shadow-sm">
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-primary/15 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-secondary/15 blur-3xl pointer-events-none"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6 lg:gap-10">
          <div className="space-y-4 max-w-2xl min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 text-primary text-xs font-bold uppercase tracking-wider">
              <Icons.Sell size={13} aria-hidden="true" />
              <span>For Creators &amp; Studios</span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-on-surface text-balance">
              Turn your digital craft into recurring income
            </h2>

            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              Publish UI kits, 3D models, code templates, graphics, audio, or video packs to a global audience of builders—with automated licensing and instant file delivery.
            </p>

            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              {CREATOR_PERKS.map((perk) => (
                <li
                  key={perk}
                  className="flex items-start gap-2 text-xs text-on-surface-variant"
                >
                  <Icons.Check
                    size={14}
                    className="text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-stretch gap-3 shrink-0">
            <Link
              to="/signup?role=seller"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold bg-primary text-on-primary hover:opacity-95 transition-opacity shadow-sm"
            >
              <span>Start Selling Free</span>
              <Icons.Next size={15} aria-hidden="true" />
            </Link>
            <Link
              to="/become-a-creator"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-sm font-semibold bg-surface-container hover:bg-surface-container-high text-on-surface border border-outline-variant/40 transition-colors"
            >
              <span>Learn How It Works</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CreatorCtaSection;
