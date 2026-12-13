// src/features/website/pages/BecomeCreatorPage.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Icons } from "@/lib/icons/index.ts";
import { Button, Card } from "@/components/ui/index.ts";
import { InfoPageShell } from "@/features/website/components/InfoPageShell.tsx";
import { useOrganization } from "@/hooks/useOrganization.ts";
import { useAuth } from "@/hooks/useAuth.ts";

export const BecomeCreatorPage: React.FC = () => {
  const { organization } = useOrganization();
  const { isAuthenticated } = useAuth();
  const brandName = organization?.shortName ?? organization?.name ?? "AssetDrop";
  const feePercentage = organization?.feePercentage ?? 10;
  const creatorShare = Math.max(0, 100 - feePercentage);
  const currencySymbol = organization?.currencySymbol ?? "$";
  const minPayout = organization?.minPayout ?? 50;

  return (
    <InfoPageShell
      badgeLabel="For Creators"
      badgeIcon={<Icons.Store size={13} />}
      secondaryBadge={`Keep ${creatorShare}% Revenue`}
      title={`Sell Your Digital Assets on ${brandName}`}
      subtitle={`Turn your UI/UX kits, 3D models, icon packs, shaders, and production code templates into recurring income with automated license keys, signed file delivery, and a dedicated creator storefront.`}
      toc={[
        { id: "why-sell", label: "Why Sell With Us" },
        { id: "what-you-can-sell", label: "Eligible Asset Types" },
        { id: "how-it-works", label: "Onboarding Steps" },
        { id: "creator-requirements", label: "Eligibility & Legal Requirements" },
      ]}
      relatedLinks={[
        { label: "Creator Guidelines", href: "/creator-guidelines" },
        { label: "Fee Structure & Payouts", href: "/payouts" },
        { label: "Seller Handbook", href: "/seller-handbook" },
      ]}
    >
      {/* Hero CTA Card */}
      <Card className="p-4 sm:p-6 rounded-2xl bg-surface-container/40 border border-primary/25 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-surface border border-outline-variant/30 space-y-1">
            <span className="text-2xl sm:text-3xl font-black text-primary">{creatorShare}%</span>
            <p className="text-xs font-semibold text-on-surface">Creator Revenue Share</p>
            <p className="text-xs text-on-surface-variant">
              Flat {feePercentage}% platform commission covering hosting, CDN, and license verification.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-surface border border-outline-variant/30 space-y-1">
            <span className="text-2xl sm:text-3xl font-black text-on-surface">
              {currencySymbol}{minPayout}
            </span>
            <p className="text-xs font-semibold text-on-surface">Minimum Payout Threshold</p>
            <p className="text-xs text-on-surface-variant">
              Transparent scheduled payouts once the standard fraud-clearance window closes.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-surface border border-outline-variant/30 space-y-1">
            <span className="text-2xl sm:text-3xl font-black text-on-surface">15 min</span>
            <p className="text-xs font-semibold text-on-surface">Signed Download Links</p>
            <p className="text-xs text-on-surface-variant">
              Anti-piracy short-lived URLs and cryptographic license keys issued automatically.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
          <Link to={isAuthenticated ? "/dashboard/seller/storefront" : "/signup"}>
            <Button variant="primary" size="md" className="w-full sm:w-auto" rightIcon={<Icons.ChevronRight size={16} />}>
              {isAuthenticated ? "Open Creator Storefront" : "Create Your Seller Account"}
            </Button>
          </Link>
          <Link to="/standards">
            <Button variant="outline" size="md" className="w-full sm:w-auto">
              Review Asset Quality Standards
            </Button>
          </Link>
        </div>
      </Card>

      {/* Why Sell */}
      <section id="why-sell" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          1. Built for Independent Digital Creators &amp; Studios
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              icon: <Icons.Store size={18} className="text-primary" />,
              title: "Custom Branded Storefront",
              body: "Launch your own public storefront URL with custom banner, avatar, bio, and curated asset collections.",
            },
            {
              icon: <Icons.KeyRound size={18} className="text-secondary" />,
              title: "Automated Multi-Tier Licensing",
              body: "Sell Standard Personal, Commercial, and Extended Enterprise tiers with cryptographic license keys generated per order.",
            },
            {
              icon: <Icons.Users size={18} className="text-success" />,
              title: "Studio Team Roles & Permissions",
              body: "Invite Store Managers, Content Uploaders, and Analysts with granular role-based access controls.",
            },
            {
              icon: <Icons.Analytics size={18} className="text-warning" />,
              title: "First-Party Demand Insights",
              body: "Track storefront visits, asset views, conversion funnels, and coupon campaigns without invasive third-party ad scripts.",
            },
          ].map((item) => (
            <Card key={item.title} className="p-4 sm:p-6 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
              <div className="flex items-center gap-2">
                {item.icon}
                <h3 className="font-bold text-sm text-on-surface">{item.title}</h3>
              </div>
              <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">{item.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Eligible Asset Types */}
      <section id="what-you-can-sell" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          2. Eligible Digital Asset Categories
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          We accept original, production-ready digital deliverables packaged up to 500 MB per archive:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs sm:text-sm">
          {[
            "UI / UX Design Systems & Figma Kits",
            "3D Models, PBR Materials & Shaders",
            "Vector Icons, Illustrations & Brand Graphics",
            "React, Next.js, Vue & Tailwind Templates",
            "Game Assets, Audio Packs & Motion Presets",
            "Developer Tools, Plugins & Boilerplates",
          ].map((cat) => (
            <div
              key={cat}
              className="flex items-center gap-2 p-3.5 rounded-xl bg-surface-container/30 border border-outline-variant/25 text-on-surface"
            >
              <Icons.Check size={15} className="text-primary shrink-0" />
              <span className="min-w-0">{cat}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Onboarding Steps */}
      <section id="how-it-works" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          3. Four Steps to Your First Sale
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { step: "01", title: "Register & Verify", desc: "Create your account, verify your email, and agree to the Creator Terms." },
            { step: "02", title: "Set Up Storefront", desc: "Claim your unique storefront slug, upload branding, and configure payout preferences." },
            { step: "03", title: "Upload & Package", desc: "Upload your cover thumbnail, screenshots, and deliverable archive with clear version notes." },
            { step: "04", title: "Publish & Earn", desc: "Once quality checks pass, buyers receive instant signed downloads and you earn on every sale." },
          ].map((item) => (
            <Card key={item.step} className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
              <span className="text-xs font-mono font-bold text-primary">STEP {item.step}</span>
              <h3 className="font-bold text-sm text-on-surface">{item.title}</h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">{item.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Creator Requirements */}
      <section id="creator-requirements" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          4. Legal Eligibility &amp; IP Verification
        </h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <li>You must be at least 18 years old (or the age of legal majority in your jurisdiction) and legally able to enter binding contracts.</li>
          <li>You must hold 100% copyright ownership or documented commercial redistribution rights for every file, font, texture, and code dependency in your upload.</li>
          <li>You are responsible for providing accurate tax identification information (such as W-9, W-8BEN, or local VAT details) prior to receiving payouts.</li>
          <li>All creators must abide by our <Link to="/creator-guidelines" className="text-primary hover:underline font-medium">Creator Guidelines</Link> and <Link to="/terms" className="text-primary hover:underline font-medium">Terms of Service</Link>.</li>
        </ul>
      </section>
    </InfoPageShell>
  );
};

export default BecomeCreatorPage;
