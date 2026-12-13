// src/features/website/pages/AboutUsPage.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Icons } from "@/lib/icons/index.ts";
import { Button, Card } from "@/components/ui/index.ts";
import { InfoPageShell } from "@/features/website/components/InfoPageShell.tsx";
import { useOrganization } from "@/hooks/useOrganization.ts";

export const AboutUsPage: React.FC = () => {
  const { organization } = useOrganization();
  const brandName = organization?.shortName ?? organization?.name ?? "AssetDrop";
  const description =
    organization?.description ||
    "A modern digital asset marketplace connecting independent designers, 3D artists, and software engineers with teams building ambitious products.";
  const supportEmail = organization?.supportEmail ?? "support@selldigitalassets.com";
  const address = organization?.address;

  return (
    <InfoPageShell
      badgeLabel="Organization"
      badgeIcon={<Icons.Store size={13} />}
      secondaryBadge="Marketplace Mission"
      title={`About ${brandName}`}
      subtitle={description}
      toc={[
        { id: "mission", label: "Our Mission" },
        { id: "pillars", label: "Core Principles" },
        { id: "ecosystem", label: "For Buyers & Creators" },
        { id: "contact-entity", label: "Company & Contact" },
      ]}
      relatedLinks={[
        { label: "Careers", href: "/careers" },
        { label: "Security & Trust", href: "/security" },
        { label: "Become a Creator", href: "/become-a-creator" },
      ]}
    >
      {/* Mission */}
      <section id="mission" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          1. Empowering Digital Craftspeople Worldwide
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          {brandName} was built to solve a recurring problem in the digital economy: talented designers, 3D artists, and engineers spend hundreds of hours crafting reusable kits, models, and codebases, yet struggle with fragmented distribution, piracy, and opaque marketplace fees. Meanwhile, product teams need verified, cleanly licensed assets they can ship commercially without legal ambiguity.
        </p>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          We bridge that gap with a security-first, privacy-respecting digital commerce platform featuring transparent licensing tiers, short-lived cryptographic download links, and direct creator storefronts.
        </p>
      </section>

      {/* Core Pillars */}
      <section id="pillars" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          2. Our Operating Principles
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <Icons.Verified size={20} className="text-primary" />
            <h3 className="font-bold text-sm text-on-surface">Verified Ownership</h3>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              Every creator warrants original IP rights, backed by clear EULA tiers and rapid DMCA enforcement.
            </p>
          </Card>

          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <Icons.Security size={20} className="text-secondary" />
            <h3 className="font-bold text-sm text-on-surface">Privacy by Design</h3>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              Zero third-party advertising trackers or data brokers—first-party telemetry with explicit user consent controls.
            </p>
          </Card>

          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <Icons.Performance size={20} className="text-success" />
            <h3 className="font-bold text-sm text-on-surface">Production Quality</h3>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              Strict technical standards for file hygiene, documentation, and malware-free delivery across every category.
            </p>
          </Card>
        </div>
      </section>

      {/* Ecosystem CTA */}
      <section id="ecosystem" className="space-y-4">
        <Card className="p-4 sm:p-6 rounded-2xl bg-surface-container/40 border border-outline-variant/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-on-surface">
              Ready to explore or publish on {brandName}?
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Browse curated digital assets or launch your independent creator storefront in minutes.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <Link to="/explore">
              <Button variant="primary" size="sm" className="w-full sm:w-auto">
                Explore Catalog
              </Button>
            </Link>
            <Link to="/become-a-creator">
              <Button variant="outline" size="sm" className="w-full sm:w-auto">
                Become a Creator
              </Button>
            </Link>
          </div>
        </Card>
      </section>

      {/* Contact & Legal Entity */}
      <section id="contact-entity" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          3. Organization Contact Information
        </h2>
        <div className="text-sm text-on-surface-variant space-y-1.5 leading-relaxed">
          <p>
            <strong>Marketplace Name:</strong> {organization?.name ?? brandName}
          </p>
          {address && (
            <p>
              <strong>Registered Address:</strong> {address}
            </p>
          )}
          <p>
            <strong>General &amp; Press Inquiries:</strong>{" "}
            <a href={`mailto:${supportEmail}`} className="text-primary hover:underline font-semibold">
              {supportEmail}
            </a>
          </p>
        </div>
      </section>
    </InfoPageShell>
  );
};

export default AboutUsPage;
