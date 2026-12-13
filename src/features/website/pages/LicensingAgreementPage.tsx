// src/features/website/pages/LicensingAgreementPage.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Icons } from "@/lib/icons/index.ts";
import { Badge, Card } from "@/components/ui/index.ts";
import { InfoPageShell } from "@/features/website/components/InfoPageShell.tsx";
import { useOrganization } from "@/hooks/useOrganization.ts";

export const LicensingAgreementPage: React.FC = () => {
  const { organization } = useOrganization();
  const brandName = organization?.shortName ?? organization?.name ?? "AssetDrop";

  return (
    <InfoPageShell
      badgeLabel="Legal Agreement (EULA)"
      badgeIcon={<Icons.KeyRound size={13} />}
      secondaryBadge="Digital Asset Licensing"
      title="End User Licensing Agreement (EULA)"
      subtitle={`This Digital Asset Licensing Agreement governs the rights granted to Buyers ("Licensees") and retained by Creators ("Licensors") for every digital asset downloaded or purchased through ${brandName}.`}
      toc={[
        { id: "grant-of-license", label: "Grant of License" },
        { id: "tier-matrix", label: "License Tier Matrix" },
        { id: "prohibited-uses", label: "Strictly Prohibited Uses" },
        { id: "ai-ml-restriction", label: "AI / ML Training Ban" },
        { id: "third-party-oss", label: "Third-Party & Open Source" },
        { id: "termination-indemnity", label: "Revocation & Liability" },
      ]}
      relatedLinks={[
        { label: "Terms of Service", href: "/terms" },
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Creator Guidelines", href: "/creator-guidelines" },
      ]}
      showLegalNotice
    >
      {/* Grant of License */}
      <section id="grant-of-license" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          1. Nature of License (Licensed, Not Sold)
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          All digital assets distributed via {brandName} (including UI/UX kits, 3D models, icons, illustrations, audio, shaders, and source code templates) are <strong>licensed, not sold</strong>. Upon completed payment and issuance of a valid license key, the Licensor grants the Licensee a non-exclusive, worldwide, non-transferable, non-sublicensable, perpetual right to use the asset strictly within the scope of the purchased license tier. All intellectual property rights and underlying copyrights remain exclusively with the original Creator.
        </p>
      </section>

      {/* Comparison Matrix */}
      <section id="tier-matrix" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          2. License Tiers &amp; Permitted Rights Comparison
        </h2>
        <div className="overflow-x-auto w-full overscroll-x-contain rounded-2xl border border-outline-variant/30 bg-surface">
          <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-outline-variant/30 bg-surface-container/50 text-xs uppercase tracking-wider text-on-surface-variant">
                <th className="py-3 px-4">Permission / Scope</th>
                <th className="py-3 px-4">Standard Personal</th>
                <th className="py-3 px-4">Commercial</th>
                <th className="py-3 px-4">Extended Enterprise</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-on-surface-variant">
              <tr>
                <td className="py-3 px-4 font-semibold text-on-surface">Authorized Seats / Users</td>
                <td className="py-3 px-4">1 Individual</td>
                <td className="py-3 px-4">1 Business Entity (up to 5 seats)</td>
                <td className="py-3 px-4">Unlimited Org / Multi-Seat</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-on-surface">Personal &amp; Portfolio Projects</td>
                <td className="py-3 px-4"><Badge variant="primary" size="sm">Included</Badge></td>
                <td className="py-3 px-4"><Badge variant="primary" size="sm">Included</Badge></td>
                <td className="py-3 px-4"><Badge variant="primary" size="sm">Included</Badge></td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-on-surface">Commercial Client Deliverables</td>
                <td className="py-3 px-4">Not Permitted</td>
                <td className="py-3 px-4"><Badge variant="primary" size="sm">Unlimited Projects</Badge></td>
                <td className="py-3 px-4"><Badge variant="primary" size="sm">Unlimited Projects</Badge></td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-on-surface">Embed in SaaS, Apps, or Games for Sale</td>
                <td className="py-3 px-4">Not Permitted</td>
                <td className="py-3 px-4">Not Permitted</td>
                <td className="py-3 px-4"><Badge variant="primary" size="sm">Included</Badge></td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-on-surface">Modify &amp; Create Derivative End Products</td>
                <td className="py-3 px-4">Yes (Non-Commercial)</td>
                <td className="py-3 px-4">Yes (Commercial)</td>
                <td className="py-3 px-4">Yes (Commercial &amp; SaaS)</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-on-surface">Resell or Redistribute Standalone Asset</td>
                <td className="py-3 px-4 font-semibold text-error">Prohibited</td>
                <td className="py-3 px-4 font-semibold text-error">Prohibited</td>
                <td className="py-3 px-4 font-semibold text-error">Prohibited</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Prohibited Uses */}
      <section id="prohibited-uses" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          3. Strictly Prohibited Uses (All Tiers)
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Regardless of the license tier purchased, the Licensee may <strong>never</strong>:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-on-surface-variant leading-relaxed">
          <li>Resell, sublicense, rent, lease, share, or redistribute the raw or lightly modified digital asset as a standalone stock item, template, UI kit, icon pack, 3D pack, or competing marketplace offering.</li>
          <li>Upload the asset source files to public repositories (such as public GitHub repos), peer-to-peer networks, or open asset libraries where third parties can extract the original files.</li>
          <li>Register any unmodified asset (such as an icon or illustration) as an exclusive trademark, service mark, or logo.</li>
          <li>Use the asset in connection with unlawful, defamatory, fraudulent, or rights-infringing products.</li>
          <li>Share a single-user license key or signed download URL with unauthorized third parties.</li>
        </ul>
      </section>

      {/* AI / ML Restriction */}
      <section id="ai-ml-restriction" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          4. Prohibition on AI / Machine Learning Training &amp; Scraping
        </h2>
        <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
          <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
            Unless an explicit written Enterprise Data License is executed directly with the Creator, Licensees are <strong>strictly prohibited</strong> from using any purchased or previewed digital asset, source code, 3D mesh, texture, or graphic to train, fine-tune, evaluate, or validate artificial intelligence, machine learning, or generative models, or to build automated scraping datasets.
          </p>
        </Card>
      </section>

      {/* Third-Party & Open Source */}
      <section id="third-party-oss" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          5. Open-Source &amp; Third-Party Components
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Certain assets (such as code templates) may incorporate or reference third-party open-source packages (e.g., MIT, Apache-2.0, BSD) or fonts. Such components remain governed by their respective open-source licenses as documented in the asset&apos;s <code className="text-xs bg-surface-container px-1.5 py-0.5 rounded">LICENSES.txt</code> or <code className="text-xs bg-surface-container px-1.5 py-0.5 rounded">README.md</code>, and nothing in this EULA restricts rights granted under those open-source licenses.
        </p>
      </section>

      {/* Termination & Liability */}
      <section id="termination-indemnity" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          6. License Revocation, Warranty Disclaimer &amp; Governing Law
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-on-surface-variant leading-relaxed">
          <li><strong>Automatic Termination on Breach or Refund</strong>: Your license terminates immediately and automatically if you breach this Agreement, initiate an unauthorized payment chargeback, or receive a full refund for the order. Upon termination, you must cease all use and destroy all copies of the asset.</li>
          <li><strong>Warranty &amp; Liability</strong>: Digital assets are provided &ldquo;as is&rdquo; by independent Creators. {brandName} acts as the marketplace intermediary and is not liable for indirect, incidental, or consequential damages arising from asset integration.</li>
          <li><strong>Relationship to Terms of Service</strong>: This EULA supplements and is incorporated into our{" "}
            <Link to="/terms" className="text-primary hover:underline font-medium">
              Terms of Service
            </Link>
            . In the event of conflict regarding asset usage rights, this Licensing Agreement controls.
          </li>
        </ul>
      </section>
    </InfoPageShell>
  );
};

export default LicensingAgreementPage;
