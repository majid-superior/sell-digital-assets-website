// src/features/website/pages/SellerHandbookPage.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Icons } from "@/lib/icons/index.ts";
import { Card } from "@/components/ui/index.ts";
import { InfoPageShell } from "@/features/website/components/InfoPageShell.tsx";
import { useOrganization } from "@/hooks/useOrganization.ts";

export const SellerHandbookPage: React.FC = () => {
  const { organization } = useOrganization();
  const brandName = organization?.shortName ?? organization?.name ?? "AssetDrop";

  return (
    <InfoPageShell
      badgeLabel="Seller Playbook"
      badgeIcon={<Icons.Library size={13} />}
      secondaryBadge="Growth & Operations"
      title="The Complete Seller Handbook"
      subtitle={`Practical operational guidance for running a high-converting digital asset business on ${brandName}—from storefront branding and tiered pricing to coupons, versioning, and studio team management.`}
      toc={[
        { id: "storefront-setup", label: "Storefront Setup" },
        { id: "pricing-tiers", label: "Pricing & License Tiers" },
        { id: "coupons-launches", label: "Coupons & Promotions" },
        { id: "updates-support", label: "Updates & Buyer Support" },
        { id: "team-management", label: "Managing Studio Teams" },
      ]}
      relatedLinks={[
        { label: "Fee Structure & Payouts", href: "/payouts" },
        { label: "Asset Quality Standards", href: "/standards" },
        { label: "Documentation", href: "/docs" },
      ]}
    >
      <section id="storefront-setup" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          1. Optimizing Your Creator Storefront
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Your storefront (<code className="text-xs bg-surface-container px-1.5 py-0.5 rounded">/your-store-slug</code>) is your public brand hub. Buyers are significantly more likely to purchase from complete, consistent storefronts.
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-on-surface-variant leading-relaxed">
          <li>Choose a clean, memorable storefront URL slug that matches your brand or studio name.</li>
          <li>Upload a sharp cover banner and square avatar that remain legible in both light and dark themes.</li>
          <li>Write a concise bio stating your specialty (e.g., &ldquo;Production Figma &amp; React SaaS Kits&rdquo;) and your typical support response time.</li>
        </ul>
      </section>

      <section id="pricing-tiers" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          2. Structuring License Tiers &amp; Pricing
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Maximize revenue per asset by offering clear value progression across our three standard license tiers:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-1.5">
            <h3 className="font-bold text-sm text-primary">Standard Personal</h3>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Entry-level price for solo learners, hobbyists, and personal portfolio projects.
            </p>
          </Card>
          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-1.5">
            <h3 className="font-bold text-sm text-secondary">Commercial</h3>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Typically 2×–3× Standard. Ideal for freelancers, agencies, and businesses shipping client or commercial work.
            </p>
          </Card>
          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-1.5">
            <h3 className="font-bold text-sm text-warning">Extended Enterprise</h3>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Typically 5×–10× Standard. Covers multi-seat teams and embedding inside commercial SaaS or end-user software.
            </p>
          </Card>
        </div>
      </section>

      <section id="coupons-launches" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          3. Launch Strategy &amp; Coupon Campaigns
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Use the Seller Dashboard&apos;s Coupons tool to create percentage or fixed-amount promo codes with expiration dates and usage caps. Early-bird launch discounts (e.g., 20% off for the first 50 buyers) drive initial velocity, verified reviews, and organic catalog ranking.
        </p>
      </section>

      <section id="updates-support" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          4. Versioning, Updates &amp; Dispute Prevention
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-on-surface-variant leading-relaxed">
          <li>Keep deliverables current when major tools (Figma, Blender, React, Tailwind) ship breaking changes.</li>
          <li>Clearly list what is <em>not</em> included in your package (such as paid third-party fonts or stock photography) to prevent buyer misunderstandings and refund disputes.</li>
          <li>Respond promptly and courteously to buyer questions; proactive fixes resolve over 90% of issues before a formal dispute is ever opened.</li>
        </ul>
      </section>

      <section id="team-management" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          5. Scaling With Studio Roles &amp; Permissions
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Growing design and engineering studios can delegate operations safely without sharing owner credentials. Invite team members via the Seller Portal under <strong>Users &amp; Roles</strong> and assign least-privilege access (<em>Store Manager</em>, <em>Content Uploader</em>, or <em>Analyst</em>). Remember that under our{" "}
          <Link to="/terms" className="text-primary hover:underline font-medium">
            Terms of Service
          </Link>
          , the storefront owner remains legally responsible for all actions performed by invited team members.
        </p>
      </section>
    </InfoPageShell>
  );
};

export default SellerHandbookPage;
