// src/features/website/pages/DocumentationPage.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Icons } from "@/lib/icons/index.ts";
import { Card } from "@/components/ui/index.ts";
import { InfoPageShell } from "@/features/website/components/InfoPageShell.tsx";
import { useOrganization } from "@/hooks/useOrganization.ts";

export const DocumentationPage: React.FC = () => {
  const { organization } = useOrganization();
  const brandName = organization?.shortName ?? organization?.name ?? "AssetDrop";

  return (
    <InfoPageShell
      badgeLabel="Documentation"
      badgeIcon={<Icons.FileText size={13} />}
      secondaryBadge="Platform Guides"
      title={`${brandName} Platform Documentation`}
      subtitle="Step-by-step technical guides for discovering, licensing, and downloading digital assets as a buyer, or publishing, managing, and distributing products as a creator."
      toc={[
        { id: "buyer-quickstart", label: "Buyer Quickstart" },
        { id: "creator-quickstart", label: "Creator Quickstart" },
        { id: "signed-downloads", label: "Signed Downloads & Checksums" },
        { id: "license-keys", label: "License Keys & Verification" },
        { id: "roles-permissions", label: "Team Roles & RBAC" },
      ]}
      relatedLinks={[
        { label: "API Reference", href: "/api-docs" },
        { label: "Help Center", href: "/help" },
        { label: "Licensing Agreement", href: "/licenses" },
      ]}
    >
      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          {
            icon: <Icons.Download size={18} className="text-primary" />,
            title: "Buyer Library & Downloads",
            desc: "Locate purchased deliverables, regenerate expired 15-minute signed download links, and retrieve invoices.",
            to: "#buyer-quickstart",
          },
          {
            icon: <Icons.UploadCloud size={18} className="text-secondary" />,
            title: "Creator Upload Pipeline",
            desc: "Upload cover thumbnails, gallery screenshots, and deliverable archives up to 500 MB independently.",
            to: "#creator-quickstart",
          },
          {
            icon: <Icons.KeyRound size={18} className="text-success" />,
            title: "Cryptographic Licenses",
            desc: "Understand Standard, Commercial, and Extended Enterprise license keys and proof-of-license records.",
            to: "#license-keys",
          },
        ].map((item) => (
          <a key={item.title} href={item.to} className="block group">
            <Card className="h-full p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 hover:border-primary/40 transition-colors space-y-2">
              <div className="flex items-center gap-2">
                {item.icon}
                <h3 className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors">
                  {item.title}
                </h3>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">{item.desc}</p>
            </Card>
          </a>
        ))}
      </div>

      {/* Buyer Quickstart */}
      <section id="buyer-quickstart" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          1. Buyer Quickstart Guide
        </h2>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <li><strong>Browse &amp; Filter</strong>: Explore assets by category, search query, or price range on the <Link to="/explore" className="text-primary hover:underline font-medium">Explore Catalog</Link>.</li>
          <li><strong>Select a License Tier</strong>: Choose Standard Personal, Commercial, or Extended Enterprise based on your end-use requirements (see our <Link to="/licenses" className="text-primary hover:underline font-medium">Licensing Agreement</Link>).</li>
          <li><strong>Checkout &amp; Instant Access</strong>: Once payment settles, your asset appears immediately in <strong>Buyer Portal &rarr; Library &rarr; Downloads</strong> along with its unique cryptographic license key under <strong>License Keys</strong>.</li>
          <li><strong>Re-Download Anytime</strong>: You can re-download purchased assets and future minor updates from your library as long as your account remains in good standing.</li>
        </ol>
      </section>

      {/* Creator Quickstart */}
      <section id="creator-quickstart" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          2. Creator Upload &amp; Publishing Workflow
        </h2>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <li><strong>Configure Your Storefront</strong>: Set your unique storefront URL slug, banner, and profile details in <strong>Seller Portal &rarr; Storefront</strong>.</li>
          <li><strong>Prepare Media &amp; Deliverables</strong>: Showcase images (cover &amp; screenshots) must be ≤ 10 MB (PNG, JPG, or WebP). Deliverable archives must be ≤ 500 MB and free of OS junk files.</li>
          <li><strong>Independent Parallel Uploads</strong>: Cover thumbnails and screenshots upload through separate non-blocking pipelines, allowing multiple screenshots to upload concurrently.</li>
          <li><strong>Publish &amp; Manage Coupons</strong>: Set tier pricing, publish to the live catalog, and create promotional discount codes from <strong>Seller Portal &rarr; Coupons</strong>.</li>
        </ol>
      </section>

      {/* Signed Downloads */}
      <section id="signed-downloads" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          3. Signed Download Links &amp; Integrity Verification
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          To prevent hotlinking and unauthorized file redistribution, every download request generates a short-lived, cryptographically signed URL valid for <strong>15 minutes</strong>. If a download link expires before completion, simply click Download again from your Buyer Library to mint a fresh signed URL. Each deliverable package is also hashed with SHA-256 so enterprise teams can verify file integrity prior to deployment.
        </p>
      </section>

      {/* License Keys */}
      <section id="license-keys" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          4. License Keys &amp; Audit Records
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Every completed order issues a unique, non-transferable license key tied to the purchasing user or organization, the specific asset version, and the purchased license tier. Enterprise compliance teams can reference these keys in software bills of materials (SBOMs) or verify them programmatically via our{" "}
          <Link to="/api-docs" className="text-primary hover:underline font-medium">
            REST API
          </Link>
          .
        </p>
      </section>

      {/* RBAC */}
      <section id="roles-permissions" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          5. Studio Team Roles &amp; Permissions (RBAC)
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Seller accounts support role-based team collaboration. Store owners can create custom roles, assign granular permissions (upload assets, manage coupons, view analytics, manage storefront), and send email invitations that onboard team members securely via <code className="text-xs bg-surface-container px-1.5 py-0.5 rounded">/accept-invite</code>.
        </p>
      </section>
    </InfoPageShell>
  );
};

export default DocumentationPage;
