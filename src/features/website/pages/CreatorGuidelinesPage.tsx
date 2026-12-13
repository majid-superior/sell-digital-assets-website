// src/features/website/pages/CreatorGuidelinesPage.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Icons } from "@/lib/icons/index.ts";
import { Card } from "@/components/ui/index.ts";
import { InfoPageShell } from "@/features/website/components/InfoPageShell.tsx";
import { useOrganization } from "@/hooks/useOrganization.ts";

export const CreatorGuidelinesPage: React.FC = () => {
  const { organization } = useOrganization();
  const brandName = organization?.shortName ?? organization?.name ?? "AssetDrop";

  return (
    <InfoPageShell
      badgeLabel="Creator Policy"
      badgeIcon={<Icons.Shield size={13} />}
      secondaryBadge="Mandatory Compliance"
      title="Creator Guidelines & Content Policy"
      subtitle={`Every creator publishing digital products on ${brandName} must adhere to these intellectual property, security, disclosure, and ethical standards to protect buyers and maintain marketplace integrity.`}
      toc={[
        { id: "ip-ownership", label: "IP & Originality" },
        { id: "ai-disclosure", label: "AI-Generated Content" },
        { id: "prohibited-assets", label: "Prohibited Content" },
        { id: "security-integrity", label: "Security & Anti-Malware" },
        { id: "listing-honesty", label: "Honest Listings" },
        { id: "enforcement", label: "Enforcement & Appeals" },
      ]}
      relatedLinks={[
        { label: "Asset Quality Standards", href: "/standards" },
        { label: "Licensing Agreement", href: "/licenses" },
        { label: "Terms of Service", href: "/terms" },
      ]}
      showLegalNotice
    >
      <section id="ip-ownership" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          1. Intellectual Property &amp; Originality Warranties
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          You may only upload digital assets that you personally created or for which you possess written, verifiable commercial rights to sublicense to end buyers.
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-on-surface-variant leading-relaxed">
          <li><strong>Zero Piracy / Ripping</strong>: Re-uploading assets scraped from other marketplaces, GitHub repositories with incompatible licenses (e.g., GPL/AGPL packaged as proprietary without disclosure), or cracked commercial templates results in immediate permanent account termination and forfeiture of pending balances.</li>
          <li><strong>Third-Party Dependencies</strong>: Open-source libraries (MIT, Apache-2.0, BSD) or free stock fonts/images bundled or referenced must be explicitly listed in a <code className="text-xs bg-surface-container px-1.5 py-0.5 rounded">LICENSES.txt</code> or <code className="text-xs bg-surface-container px-1.5 py-0.5 rounded">README.md</code> inside your deliverable archive.</li>
          <li><strong>Trademarks &amp; Likeness</strong>: Do not include third-party brand logos, celebrity likenesses, or copyrighted characters in commercial assets unless strictly used as non-bundled placeholder preview imagery clearly marked as &ldquo;Not Included.&rdquo;</li>
        </ul>
      </section>

      <section id="ai-disclosure" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          2. Generative AI &amp; Assisted Asset Disclosure
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Assets created wholly or substantially with generative AI tools must comply with our transparency standards:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <h3 className="font-bold text-sm text-primary flex items-center gap-1.5">
              <Icons.Check size={16} /> Permitted With Disclosure
            </h3>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              Human-curated, cleaned, and commercially usable assets that use AI as part of the workflow—provided you disclose AI usage in the asset description and verify the underlying tool grants commercial rights.
            </p>
          </Card>
          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <h3 className="font-bold text-sm text-error flex items-center gap-1.5">
              <Icons.Close size={16} /> Strictly Prohibited
            </h3>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              Bulk-generated, unedited raw AI outputs, prompts designed to mimic living artists&apos; protected styles, or assets containing unverified copyrighted training fragments.
            </p>
          </Card>
        </div>
      </section>

      <section id="prohibited-assets" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          3. Prohibited Assets &amp; Restricted Categories
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          The following categories are strictly banned from the marketplace under all circumstances:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-on-surface-variant leading-relaxed">
          <li>Malware, spyware, keyloggers, cryptominers, obfuscated backdoors, or exploit kits.</li>
          <li>Phishing kits, spoofed banking/login templates, fake identity/document generators, or spam automation scripts.</li>
          <li>Copyrighted audiovisual media, leaked databases, personal data lists, or credential dumps.</li>
          <li>Hateful, harassing, violent, non-consensual, or sexually explicit content.</li>
          <li>Assets violating international export controls or sanctions regulations.</li>
        </ul>
      </section>

      <section id="security-integrity" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          4. Security, Clean Code &amp; No Hidden Telemetry
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Code templates, plugins, and scripts must never contain undisclosed phone-home tracking scripts, remote code execution hooks, hardcoded credentials, or unauthorized license-kill switches that disable a buyer&apos;s legally purchased deliverable.
        </p>
      </section>

      <section id="listing-honesty" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          5. Accurate Previews, Pricing &amp; Buyer Support
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-on-surface-variant leading-relaxed">
          <li>Cover thumbnails and gallery screenshots must accurately depict the contents of the downloadable archive.</li>
          <li>Clearly specify required software versions (e.g., Figma, Blender 4.2+, React 19, Node 20+) and file formats included.</li>
          <li>Creators must respond to buyer technical defect reports within <strong>72 hours</strong>. Unresolved material defects entitle the buyer to a full refund charged against the seller balance.</li>
          <li>Fake reviews, self-purchasing to manipulate rankings, or off-platform payment solicitation to bypass marketplace fees are strictly forbidden.</li>
        </ul>
      </section>

      <section id="enforcement" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          6. Moderation, Suspension &amp; Appeals
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Violations may result in asset delisting, temporary payout holds, or permanent account suspension depending on severity. If you believe an enforcement action was taken in error, you may submit a formal appeal with supporting documentation via our{" "}
          <Link to="/help" className="text-primary hover:underline font-medium">
            Help Center
          </Link>{" "}
          within 14 calendar days.
        </p>
      </section>
    </InfoPageShell>
  );
};

export default CreatorGuidelinesPage;
