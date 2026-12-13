// src/features/website/pages/PolicyPage.tsx
import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { Icons } from "@/lib/icons/index.ts";
import { Card, Badge, Button } from "@/components/ui/index.ts";
import { InfoPageShell } from "@/features/website/components/InfoPageShell.tsx";
import { useOrganization } from "@/hooks/useOrganization.ts";
import {
  getTelemetryConsent,
  setTelemetryConsent,
  type ConsentStatus,
} from "@/services/telemetry/telemetryStorage.ts";

export const PolicyPage: React.FC = () => {
  const { organization } = useOrganization();
  const brandName = organization?.shortName ?? organization?.name ?? "AssetDrop";
  const supportEmail = organization?.supportEmail ?? "support@selldigitalassets.com";

  const [consentStatus, setConsentStatus] = useState<ConsentStatus>(() =>
    getTelemetryConsent()
  );

  useEffect(() => {
    const handleConsentChange = (e: CustomEvent<ConsentStatus>) => {
      setConsentStatus(e.detail);
    };

    window.addEventListener(
      "telemetry:consent_changed",
      handleConsentChange as EventListener
    );
    return () => {
      window.removeEventListener(
        "telemetry:consent_changed",
        handleConsentChange as EventListener
      );
    };
  }, []);

  const handleToggleConsent = (status: "granted" | "denied") => {
    setTelemetryConsent(status);
    setConsentStatus(status);
    if (status === "granted") {
      toast.success("Preferences Saved", {
        description: "Analytics telemetry enabled. Thank you for helping us improve our catalog.",
      });
    } else {
      toast.info("Preferences Saved", {
        description: "Non-essential behavioral telemetry paused. Only strictly essential session storage is active.",
      });
    }
  };

  return (
    <InfoPageShell
      badgeLabel="Legal & Compliance"
      badgeIcon={<Icons.Security size={13} />}
      secondaryBadge="GDPR, UK DPA & CCPA/CPRA"
      lastUpdated="December 2026"
      title="Privacy & Data Protection Policy"
      subtitle={`We believe in complete transparency and privacy by design. This policy explains how ${brandName} collects, uses, retains, and safeguards personal information, license records, and first-party telemetry.`}
      toc={[
        { id: "scope", label: "Scope & Legal Bases" },
        { id: "data-collected", label: "Data We Collect" },
        { id: "zero-ad-brokers", label: "Zero Third-Party Ads" },
        { id: "cookies-storage", label: "Cookies & Storage" },
        { id: "anti-piracy", label: "Anti-Piracy & Security" },
        { id: "retention-transfers", label: "Retention & Transfers" },
        { id: "data-rights", label: "Your Privacy Rights" },
        { id: "children-breach", label: "Children & Breach Notice" },
      ]}
      relatedLinks={[
        { label: "Terms of Service", href: "/terms" },
        { label: "Licensing Agreement", href: "/licenses" },
        { label: "Security & Trust", href: "/security" },
      ]}
      showLegalNotice
    >
      {/* Interactive Privacy Preferences Box */}
      <Card className="p-4 sm:p-6 rounded-2xl bg-surface-container/40 border border-outline-variant/30 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <Icons.Shield size={18} className="text-primary shrink-0" />
              <h2 className="text-base font-bold text-on-surface">
                Your Live Telemetry &amp; Cookie Preferences
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Manage how your session attention, dwell time, and search preferences are tracked.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              variant={consentStatus === "granted" ? "primary" : "outline"}
              size="sm"
              onClick={() => handleToggleConsent("granted")}
              className="cursor-pointer text-xs font-semibold"
            >
              <Icons.Check size={14} className="mr-1" /> All Telemetry Enabled
            </Button>
            <Button
              type="button"
              variant={consentStatus === "denied" ? "secondary" : "outline"}
              size="sm"
              onClick={() => handleToggleConsent("denied")}
              className="cursor-pointer text-xs font-semibold"
            >
              Essential Only
            </Button>
          </div>
        </div>

        <div className="pt-2 text-xs text-on-surface-variant border-t border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            Current Status:{" "}
            <strong className="text-on-surface uppercase">
              {consentStatus === "granted"
                ? "Full First-Party Analytics Allowed"
                : consentStatus === "denied"
                ? "Essential Storage Only (Tracking Blocked)"
                : "Pending User Consent"}
            </strong>
          </span>
          <span className="text-[11px] text-on-surface-variant/80">
            Zero third-party ad tracking cookies are ever used. We honor Global Privacy Control (GPC).
          </span>
        </div>
      </Card>

      {/* Section 1 */}
      <section id="scope" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          1. Scope, Role &amp; Legal Bases for Processing
        </h2>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          This Privacy Policy applies to the {brandName} digital assets marketplace, public creator storefronts, buyer and seller dashboards, and client APIs (collectively, the &ldquo;Platform&rdquo;). Under GDPR and UK DPA, we process personal data based on: (a) <strong>Contract Performance</strong> (account provisioning, checkout, license key issuance, signed file delivery); (b) <strong>Legal Obligation</strong> (tax, accounting, anti-fraud, and DMCA compliance); (c) <strong>Legitimate Interest</strong> (platform security, anti-piracy anomaly detection); and (d) <strong>Explicit Consent</strong> (optional first-party behavioral telemetry and marketing newsletters).
        </p>
      </section>

      {/* Section 2 */}
      <section id="data-collected" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          2. Categories of Information We Collect
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <h3 className="font-bold text-sm text-primary flex items-center gap-1.5">
              <Icons.Users size={16} /> User Account &amp; Storefront Records
            </h3>
            <p className="text-on-surface-variant leading-relaxed">
              Display name, email address, bcrypt-salted password hash, account role (Buyer, Seller, or Team Role), storefront metadata, and payout/tax verification records provided during seller onboarding.
            </p>
          </Card>

          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <h3 className="font-bold text-sm text-secondary flex items-center gap-1.5">
              <Icons.Download size={16} /> Licenses &amp; Fulfillment Audits
            </h3>
            <p className="text-on-surface-variant leading-relaxed">
              Order identifiers, cryptographic license keys, purchased tier selections, SHA-256 file checksums, and signed download timestamps. Payment card numbers are handled exclusively by PCI-DSS payment processors and never stored by us.
            </p>
          </Card>

          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <h3 className="font-bold text-sm text-success flex items-center gap-1.5">
              <Icons.Eye size={16} /> Attention &amp; Dwell Telemetry (Optional)
            </h3>
            <p className="text-on-surface-variant leading-relaxed">
              When consented, we measure active reading time, scroll progress, and section interactions via first-party browser APIs to help creators improve catalog listings.
            </p>
          </Card>

          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <h3 className="font-bold text-sm text-warning flex items-center gap-1.5">
              <Icons.Search size={16} /> Search &amp; Category Demand
            </h3>
            <p className="text-on-surface-variant leading-relaxed">
              Aggregated keyword searches and category browsing flows used to compute catalog demand metrics without building cross-site advertising profiles.
            </p>
          </Card>
        </div>
      </section>

      {/* Section 3 */}
      <section id="zero-ad-brokers" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          3. Zero Third-Party Advertising &amp; No Sale of Personal Data
        </h2>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          We <strong>do not sell or share</strong> personal information for cross-context behavioral advertising as defined under CCPA/CPRA, and we do not embed third-party ad pixels (such as Meta Pixel or third-party data brokers). All first-party telemetry is ingested via our own API (<code className="text-xs bg-surface-container px-1.5 py-0.5 rounded">/api/v1/analytics/events/batch</code>) and stored strictly in our managed database. Sub-processors are limited to essential cloud hosting, transactional email, and PCI-compliant payment/payout rails bound by Data Processing Agreements (DPAs).
        </p>
      </section>

      {/* Section 4 */}
      <section id="cookies-storage" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          4. Cookie &amp; Browser Storage Disclosures
        </h2>
        <div className="overflow-x-auto w-full overscroll-x-contain rounded-2xl border border-outline-variant/30 bg-surface">
          <table className="w-full text-left text-xs border-collapse min-w-[560px]">
            <thead>
              <tr className="border-b border-outline-variant/30 bg-surface-container/50 uppercase tracking-wider text-on-surface-variant font-semibold">
                <th className="py-3 px-4">Storage Key</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Purpose &amp; Retention</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-on-surface-variant">
              <tr>
                <td className="py-3 px-4 font-mono font-semibold text-on-surface">as_auth_token</td>
                <td className="py-3 px-3">LocalStorage / Session</td>
                <td className="py-3 px-4"><Badge variant="default" size="sm">Strictly Essential</Badge></td>
                <td className="py-3 px-4">JWT bearer token authorizing authenticated API requests and signed download links.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-mono font-semibold text-on-surface">sda_sid</td>
                <td className="py-3 px-3">SessionStorage</td>
                <td className="py-3 px-4"><Badge variant="default" size="sm">Strictly Essential</Badge></td>
                <td className="py-3 px-4">Rotates session identifiers after 30 minutes of inactivity to prevent session fixation.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-mono font-semibold text-on-surface">sda_vid</td>
                <td className="py-3 px-3">LocalStorage</td>
                <td className="py-3 px-4"><Badge variant="primary" size="sm">Analytics (Optional)</Badge></td>
                <td className="py-3 px-4">Pseudonymous RFC 4122 UUID distinguishing repeat visitors from new visitors.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-mono font-semibold text-on-surface">sda_telemetry_consent</td>
                <td className="py-3 px-3">LocalStorage</td>
                <td className="py-3 px-4"><Badge variant="outline" size="sm">Consent Memory</Badge></td>
                <td className="py-3 px-4">Stores whether you opted in or out of optional behavioral telemetry.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 5 */}
      <section id="anti-piracy" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          5. Anti-Piracy &amp; Download Auditing
        </h2>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          To protect creators against scraping, credential stuffing, and unauthorized redistribution, our file delivery engine issues short-lived signed download URLs valid for 15 minutes. Download access logs record IP addresses, user IDs, and timestamps solely to detect anomalous bursts (such as multi-IP license key sharing) and maintain audit integrity.
        </p>
      </section>

      {/* Section 6 */}
      <section id="retention-transfers" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          6. Data Retention Schedule &amp; International Transfers
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-on-surface-variant leading-relaxed">
          <li><strong>Account Profiles</strong>: Retained while your account is active and deleted or anonymized within 30 days of a verified deletion request.</li>
          <li><strong>Financial, Tax &amp; License Ledgers</strong>: Retained for up to 7 years (or as mandated by applicable tax, audit, and commercial contract law) to preserve proof of perpetual digital asset licenses.</li>
          <li><strong>Security &amp; Download Logs</strong>: Retained for up to 12 months for fraud prevention and abuse investigation.</li>
          <li><strong>Cross-Border Safeguards</strong>: Where personal data is transferred outside the EEA/UK, we rely on Standard Contractual Clauses (SCCs) and equivalent lawful transfer mechanisms.</li>
        </ul>
      </section>

      {/* Section 7 */}
      <section id="data-rights" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          7. Your Rights under GDPR, UK DPA &amp; CCPA/CPRA
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-on-surface-variant leading-relaxed">
          <li><strong>Right of Access &amp; Portability</strong>: Request a machine-readable export of your account records and active license grants.</li>
          <li><strong>Right to Rectification</strong>: Update your display name, password, or storefront profile anytime via your dashboard.</li>
          <li><strong>Right to Erasure</strong>: Request deletion of your account (subject to statutory retention of tax invoices and issued license records).</li>
          <li><strong>Right to Restrict, Object &amp; Withdraw Consent</strong>: Pause optional telemetry instantly using the preference controls above, or unsubscribe from weekly drops at any time.</li>
          <li><strong>Non-Discrimination</strong>: Exercising any privacy right will never result in degraded service or discriminatory pricing.</li>
        </ul>
      </section>

      {/* Section 8 */}
      <section id="children-breach" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          8. Children&apos;s Privacy, Breach Notification &amp; Contact
        </h2>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          <strong>Children&apos;s Privacy</strong>: {brandName} is not directed to individuals under 16 (or 18 for commercial transactions). We do not knowingly collect personal data from children; if we learn such data was collected, we will promptly delete it.
        </p>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          <strong>Security Incident Notification</strong>: In the event of a confirmed personal data breach posing risk to user rights, we will notify affected users and relevant supervisory authorities in accordance with applicable statutory timelines (including GDPR Article 33/34).
        </p>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          To exercise any data rights or contact our Data Protection &amp; Compliance team, email{" "}
          <a href={`mailto:${supportEmail}`} className="text-primary hover:underline font-semibold break-all">
            {supportEmail}
          </a>
          .
        </p>
      </section>
    </InfoPageShell>
  );
};

export default PolicyPage;
