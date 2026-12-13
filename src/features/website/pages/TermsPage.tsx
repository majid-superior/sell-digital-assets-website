// src/features/website/pages/TermsPage.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Icons } from "@/lib/icons/index.ts";
import { Card } from "@/components/ui/index.ts";
import { InfoPageShell } from "@/features/website/components/InfoPageShell.tsx";
import { useOrganization } from "@/hooks/useOrganization.ts";

export const TermsPage: React.FC = () => {
  const { organization } = useOrganization();
  const brandName = organization?.shortName ?? organization?.name ?? "AssetDrop";
  const supportEmail = organization?.supportEmail ?? "support@selldigitalassets.com";

  return (
    <InfoPageShell
      badgeLabel="Legal Contract"
      badgeIcon={<Icons.FileText size={13} />}
      secondaryBadge="Digital Asset Marketplace"
      lastUpdated="December 2026"
      title="Terms of Service & Marketplace Conditions"
      subtitle={`These Terms of Service ("Terms") constitute a legally binding agreement between you and ${brandName} governing your access to the marketplace, digital asset purchases, signed downloads, and creator storefront operations.`}
      toc={[
        { id: "acceptance", label: "Acceptance & Role" },
        { id: "accounts", label: "Accounts & Teams" },
        { id: "licensing", label: "Licensing Tiers" },
        { id: "delivery-refunds", label: "Delivery, EU Waiver & Refunds" },
        { id: "creators-taxes", label: "Creators, Payouts & Taxes" },
        { id: "prohibited", label: "Prohibited Conduct" },
        { id: "dmca", label: "DMCA & IP Claims" },
        { id: "indemnity-liability", label: "Indemnity & Liability" },
        { id: "disputes-law", label: "Disputes, Export & General" },
      ]}
      relatedLinks={[
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Licensing Agreement (EULA)", href: "/licenses" },
        { label: "Fee Structure & Payouts", href: "/payouts" },
      ]}
      showLegalNotice
    >
      {/* Quick Summary Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 sm:p-5 rounded-2xl bg-surface-container/30 border border-outline-variant/30 space-y-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <Icons.Check size={16} />
          </div>
          <h3 className="font-bold text-sm text-on-surface">Verified IP Ownership</h3>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Creators warrant 100% intellectual property ownership or authorized commercial sub-licensing of all uploaded deliverables.
          </p>
        </Card>

        <Card className="p-4 sm:p-5 rounded-2xl bg-surface-container/30 border border-outline-variant/30 space-y-2">
          <div className="w-8 h-8 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center">
            <Icons.Security size={16} />
          </div>
          <h3 className="font-bold text-sm text-on-surface">Signed 15-Min Downloads</h3>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Expiring cryptographic download tokens and SHA-256 checksums protect both buyers and creators.
          </p>
        </Card>

        <Card className="p-4 sm:p-5 rounded-2xl bg-surface-container/30 border border-outline-variant/30 space-y-2">
          <div className="w-8 h-8 rounded-lg bg-success/10 text-success flex items-center justify-center">
            <Icons.Wallet size={16} />
          </div>
          <h3 className="font-bold text-sm text-on-surface">Transparent Licensing</h3>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Standard, Commercial, and Extended Enterprise tiers grant clear perpetual end-use permissions.
          </p>
        </Card>
      </div>

      {/* Section 1 */}
      <section id="acceptance" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          1. Acceptance of Terms &amp; Marketplace Intermediary Role
        </h2>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          By accessing {brandName}, browsing creator storefronts, purchasing digital licenses, or uploading deliverables, you agree to be bound by these Terms, our{" "}
          <Link to="/privacy" className="text-primary hover:underline font-medium">Privacy Policy</Link>, and our{" "}
          <Link to="/licenses" className="text-primary hover:underline font-medium">End User Licensing Agreement (EULA)</Link>. If you do not agree, you must discontinue use immediately.
        </p>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          <strong>Intermediary Status</strong>: {brandName} operates as an online marketplace and technical distribution venue connecting independent Creators (&ldquo;Sellers&rdquo;) and Purchasers (&ldquo;Buyers&rdquo;). Unless explicitly stated otherwise, {brandName} is not the author, licensor, or owner of third-party digital assets listed on the Platform, and the direct license contract for each asset is formed between the Creator and the Buyer.
        </p>
      </section>

      {/* Section 2 */}
      <section id="accounts" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          2. User Accounts, Eligibility &amp; Team Roles
        </h2>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          You must be at least 18 years old or the legal age of majority in your jurisdiction to create an account or transact. You are solely responsible for safeguarding your login credentials and for all actions occurring under your account.
        </p>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          Sellers may invite authorized team members with scoped roles (<em>Store Manager</em>, <em>Content Uploader</em>, or <em>Analyst</em>). Storefront owners remain fully and vicariously liable for all uploads, pricing changes, and actions executed by their sub-accounts.
        </p>
      </section>

      {/* Section 3 */}
      <section id="licensing" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          3. Digital Asset Licensing Tiers
        </h2>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          All items distributed on the Platform are <strong>licensed, not sold</strong>. Copyright remains with the original Creator. Upon payment, Buyers receive a non-exclusive, non-transferable license key governed by our full{" "}
          <Link to="/licenses" className="text-primary hover:underline font-medium">Licensing Agreement</Link>:
        </p>
        <div className="space-y-3 text-xs sm:text-sm">
          <div className="p-4 rounded-xl border border-outline-variant/30 bg-surface">
            <span className="font-bold text-sm text-primary block mb-1">Standard Personal License</span>
            <p className="text-on-surface-variant leading-relaxed">
              Permits use in personal or non-commercial projects for one individual. Commercial use, redistribution, sublicensing, or resale is strictly prohibited.
            </p>
          </div>
          <div className="p-4 rounded-xl border border-outline-variant/30 bg-surface">
            <span className="font-bold text-sm text-secondary block mb-1">Commercial License</span>
            <p className="text-on-surface-variant leading-relaxed">
              Permits use in unlimited commercial projects and client deliverables for one business entity. Does not allow resale as a standalone competing asset or embedding in software distributed to end users.
            </p>
          </div>
          <div className="p-4 rounded-xl border border-outline-variant/30 bg-surface">
            <span className="font-bold text-sm text-warning block mb-1">Extended Enterprise License</span>
            <p className="text-on-surface-variant leading-relaxed">
              Grants multi-seat organizational access and permission to embed the asset within commercial SaaS products, mobile apps, or games distributed to end users, without attribution requirements.
            </p>
          </div>
        </div>
      </section>

      {/* Section 4 */}
      <section id="delivery-refunds" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          4. Digital Delivery, Right of Withdrawal Waiver &amp; Refund Policy
        </h2>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          Upon verified payment, digital deliverables become immediately accessible in your Buyer Library via cryptographically signed 15-minute download URLs.
        </p>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          <strong>EU / UK Digital Content Withdrawal Notice</strong>: By initiating checkout and requesting immediate access to downloadable digital content, EU and UK consumers expressly consent to immediate performance and acknowledge that they lose their statutory 14-day right of withdrawal once download access is granted.
        </p>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          <strong>Refund Eligibility</strong>: Because digital files cannot be returned once accessed, sales are non-refundable after download unless:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-on-surface-variant leading-relaxed">
          <li>The digital archive is corrupt, incomplete, or technically broken and the Creator fails to supply a working fix within 72 hours.</li>
          <li>The deliverable materially contradicts the specifications or screenshots shown on the product page.</li>
          <li>A verified duplicate payment occurred due to a payment gateway error.</li>
        </ul>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          <strong>Chargebacks</strong>: Filing a fraudulent or unauthorized payment chargeback immediately revokes all associated licenses and may result in permanent account suspension.
        </p>
      </section>

      {/* Section 5 */}
      <section id="creators-taxes" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          5. Creator Warranties, Payouts &amp; Tax Obligations
        </h2>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          Creators represent and warrant that all uploaded files: (i) are 100% original or properly licensed for commercial redistribution; (ii) contain no malware, trojans, undisclosed telemetry, or backdoors; and (iii) do not infringe any third-party copyrights, trademarks, patents, or publicity rights.
        </p>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          Commission splits, minimum payout thresholds, and 14-day fraud clearance holds are governed by our{" "}
          <Link to="/payouts" className="text-primary hover:underline font-medium">Fee Structure &amp; Payouts</Link>{" "}
          policy. Buyers and Creators are responsible for all applicable VAT, GST, sales, or income taxes in their respective jurisdictions.
        </p>
      </section>

      {/* Section 6 */}
      <section id="prohibited" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          6. Prohibited Conduct, Scraping &amp; AI Training Restrictions
        </h2>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          You agree not to: (a) scrape, crawl, or harvest storefronts, previews, or catalog data via automated tools; (b) redistribute single-user download links or license keys; (c) reverse-engineer license verification mechanisms; (d) use platform assets or previews to train machine learning or generative AI models without written authorization; or (e) manipulate rankings, reviews, or dwell telemetry artificially.
        </p>
      </section>

      {/* Section 7 */}
      <section id="dmca" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          7. DMCA Copyright Infringement &amp; Repeat Infringer Policy
        </h2>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          We comply with the Digital Millennium Copyright Act (17 U.S.C. § 512) and equivalent international IP laws. To submit a takedown notice, send: (1) identification of the copyrighted work; (2) the exact infringing marketplace URL; (3) your full legal name and contact information; (4) a good-faith belief statement; and (5) a statement under penalty of perjury that you are authorized to act for the copyright owner to{" "}
          <a href={`mailto:${supportEmail}`} className="text-primary hover:underline font-semibold break-all">
            {supportEmail}
          </a>{" "}
          (Subject: &ldquo;DMCA Takedown Notice&rdquo;). We maintain a strict policy terminating accounts of repeat infringers.
        </p>
      </section>

      {/* Section 8 */}
      <section id="indemnity-liability" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          8. Indemnification, Disclaimers &amp; Limitation of Liability
        </h2>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          <strong>Indemnification</strong>: You agree to defend, indemnify, and hold harmless {brandName}, its affiliates, officers, and employees from any third-party claims, damages, liabilities, and reasonable legal fees arising out of your breach of these Terms, your uploaded digital assets, or your infringement of any intellectual property or legal right.
        </p>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          <strong>Warranty Disclaimer &amp; Liability Cap</strong>: To the fullest extent permitted by law, the Platform and all digital assets are provided &ldquo;AS IS&rdquo; and &ldquo;AS AVAILABLE&rdquo; without warranties of merchantability, fitness for a particular purpose, or non-infringement. In no event shall {brandName} be liable for indirect, incidental, punitive, or consequential damages, or lost profits. Our aggregate liability for any claim shall not exceed the greater of the total platform fees paid by you in the twelve (12) months preceding the claim or USD $100.
        </p>
      </section>

      {/* Section 9 */}
      <section id="disputes-law" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          9. Dispute Resolution, Export Controls, Force Majeure &amp; Severability
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-on-surface-variant leading-relaxed">
          <li><strong>Informal Resolution &amp; Governing Law</strong>: Before initiating formal legal action, parties agree to attempt good-faith informal resolution by contacting our compliance team for 30 days. Where permitted by applicable consumer protection law, disputes shall be resolved individually (without class or representative actions).</li>
          <li><strong>Export Controls &amp; Sanctions</strong>: You represent that you are not located in, or a resident of, any embargoed territory or listed on any government restricted-party list, and you will comply with all applicable export control laws.</li>
          <li><strong>Force Majeure</strong>: Neither party is liable for delays caused by events beyond reasonable control (including natural disasters, cloud infrastructure outages, war, or governmental orders).</li>
          <li><strong>Severability &amp; Updates</strong>: If any provision is held unenforceable, the remaining provisions remain in full force. We may update these Terms with notice on this page; continued use after the effective date constitutes acceptance.</li>
        </ul>
      </section>
    </InfoPageShell>
  );
};

export default TermsPage;
