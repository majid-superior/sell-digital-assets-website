// src/features/website/pages/SecurityTrustPage.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Icons } from "@/lib/icons/index.ts";
import { Card } from "@/components/ui/index.ts";
import { InfoPageShell } from "@/features/website/components/InfoPageShell.tsx";
import { useOrganization } from "@/hooks/useOrganization.ts";

export const SecurityTrustPage: React.FC = () => {
  const { organization } = useOrganization();
  const brandName = organization?.shortName ?? organization?.name ?? "AssetDrop";
  const supportEmail = organization?.supportEmail ?? "support@selldigitalassets.com";

  return (
    <InfoPageShell
      badgeLabel="Security & Trust"
      badgeIcon={<Icons.Security size={13} />}
      secondaryBadge="Defense in Depth"
      title={`Security, Integrity & Trust at ${brandName}`}
      subtitle="How we safeguard creator intellectual property, buyer payment flows, deliverable archives, and user credentials across our entire digital asset infrastructure."
      toc={[
        { id: "architecture", label: "Security Architecture" },
        { id: "deliverable-safety", label: "Malware & Anti-Piracy" },
        { id: "payments-data", label: "Payments & Privacy" },
        { id: "vulnerability-disclosure", label: "Responsible Disclosure" },
      ]}
      relatedLinks={[
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Terms of Service", href: "/terms" },
        { label: "Licensing Agreement", href: "/licenses" },
      ]}
      showLegalNotice
    >
      {/* Architecture Highlights */}
      <section id="architecture" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          1. Infrastructure &amp; Account Security
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              icon: <Icons.Lock size={18} className="text-primary" />,
              title: "Encryption in Transit & At Rest",
              desc: "All traffic is enforced over TLS 1.2+/HTTPS. Passwords are salted and hashed using industry-standard bcrypt—never stored or logged in plaintext.",
            },
            {
              icon: <Icons.KeyRound size={18} className="text-secondary" />,
              title: "Short-Lived JWT & Session Controls",
              desc: "Access tokens rotate automatically via secure refresh flows, with brute-force login attempt limits, account lockout windows, and role-based access control (RBAC).",
            },
            {
              icon: <Icons.Download size={18} className="text-success" />,
              title: "15-Minute Signed Download URLs",
              desc: "Deliverable files are never exposed via public bucket URLs. Every authorized download mints an expiring, cryptographically signed link audited by IP and user ID.",
            },
            {
              icon: <Icons.Shield size={18} className="text-warning" />,
              title: "Strict Role Isolation & Audit Trails",
              desc: "Seller studio teams operate with granular least-privilege permissions, ensuring uploaders and analysts cannot modify payout settings or owner credentials.",
            },
          ].map((item) => (
            <Card key={item.title} className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
              <div className="flex items-center gap-2">
                {item.icon}
                <h3 className="font-bold text-sm text-on-surface">{item.title}</h3>
              </div>
              <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">{item.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Deliverable Safety */}
      <section id="deliverable-safety" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          2. Deliverable Integrity, Malware Scanning &amp; Anti-Piracy
        </h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <li><strong>Pre-Flight &amp; Server-Side Validation</strong>: Uploads enforce strict MIME type, extension, and size validation (10 MB for showcase images, 500 MB for deliverable packages).</li>
          <li><strong>SHA-256 Checksums</strong>: Uploaded archives are cryptographically hashed to verify file integrity between creator upload and buyer download.</li>
          <li><strong>Malware &amp; Abuse Screening</strong>: Automated scanning and policy moderation flag suspicious executables, obfuscated scripts, or malicious payloads before buyer access.</li>
          <li><strong>Anomaly Detection</strong>: Rapid multi-IP download spikes or automated scraping attempts trigger automatic throttling and license audit review to protect creators from piracy.</li>
        </ul>
      </section>

      {/* Payments & Privacy */}
      <section id="payments-data" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          3. Payment Isolation &amp; Privacy Compliance
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          We never store raw payment card numbers (PAN) or CVV codes on our servers. All payment transactions are tokenized and processed through PCI-DSS compliant payment gateways. Furthermore, our platform operates with zero third-party advertising trackers; see our{" "}
          <Link to="/privacy" className="text-primary hover:underline font-medium">
            Privacy Policy
          </Link>{" "}
          for full GDPR and CCPA/CPRA disclosures and live telemetry controls.
        </p>
      </section>

      {/* Responsible Disclosure */}
      <section id="vulnerability-disclosure" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          4. Responsible Vulnerability Disclosure
        </h2>
        <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
          <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
            If you are a security researcher and discover a potential vulnerability in {brandName}, please report it responsibly to{" "}
            <a href={`mailto:${supportEmail}`} className="text-primary hover:underline font-semibold">
              {supportEmail}
            </a>{" "}
            with reproduction steps and impact details. We commit to acknowledging reports promptly, refraining from legal action against good-faith research that avoids accessing other users&apos; data or disrupting service availability, and coordinating remediation transparently.
          </p>
        </Card>
      </section>
    </InfoPageShell>
  );
};

export default SecurityTrustPage;
