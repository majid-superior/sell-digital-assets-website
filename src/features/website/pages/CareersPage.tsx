// src/features/website/pages/CareersPage.tsx
import React from "react";
import { Icons } from "@/lib/icons/index.ts";
import { Badge, Card } from "@/components/ui/index.ts";
import { InfoPageShell } from "@/features/website/components/InfoPageShell.tsx";
import { useOrganization } from "@/hooks/useOrganization.ts";

const OPEN_ROLES = [
  {
    title: "Senior Full-Stack Engineer (TypeScript / React / Node)",
    department: "Platform Engineering",
    location: "Remote (Global)",
    type: "Full-Time",
    summary: "Build high-throughput upload pipelines, storefront architecture, and zero-CLS marketplace experiences.",
  },
  {
    title: "Security & Trust Engineer",
    department: "Security",
    location: "Remote (Global)",
    type: "Full-Time",
    summary: "Harden signed download infrastructure, automated archive malware scanning, and anti-piracy anomaly detection.",
  },
  {
    title: "Product Designer (Design Systems)",
    department: "Design",
    location: "Remote (Global)",
    type: "Full-Time",
    summary: "Craft responsive mobile-first workflows and Material 3 design tokens for creators and enterprise buyers.",
  },
  {
    title: "Creator Ecosystem & Quality Specialist",
    department: "Operations",
    location: "Remote (Global)",
    type: "Full-Time",
    summary: "Review digital asset submissions, support top studios, and maintain marketplace quality benchmarks.",
  },
];

export const CareersPage: React.FC = () => {
  const { organization } = useOrganization();
  const brandName = organization?.shortName ?? organization?.name ?? "AssetDrop";
  const supportEmail = organization?.supportEmail ?? "support@selldigitalassets.com";

  return (
    <InfoPageShell
      badgeLabel="Careers"
      badgeIcon={<Icons.Users size={13} />}
      secondaryBadge="Remote-First Team"
      title={`Build the Future of Digital Commerce at ${brandName}`}
      subtitle="We are a distributed team of engineers, designers, and trust specialists building transparent infrastructure for independent digital creators."
      toc={[
        { id: "values", label: "How We Work" },
        { id: "open-roles", label: "Open Positions" },
        { id: "apply", label: "How to Apply" },
        { id: "eeo", label: "Equal Opportunity" },
      ]}
      relatedLinks={[
        { label: "About Us", href: "/about" },
        { label: "Security & Trust", href: "/security" },
        { label: "Privacy Policy", href: "/privacy" },
      ]}
    >
      {/* Culture & Values */}
      <section id="values" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          1. How We Work
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title: "Remote-First & Async",
              desc: "We hire globally, respect deep focus time, and document decisions transparently rather than living in meetings.",
            },
            {
              title: "Craft Over Shortcuts",
              desc: "We obsess over performance, accessible responsive UI, clean APIs, and creator trust in every release.",
            },
            {
              title: "High Ownership",
              desc: "Small autonomous teams own features end-to-end—from architecture and security review to production telemetry.",
            },
          ].map((val) => (
            <Card key={val.title} className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
              <h3 className="font-bold text-sm text-on-surface">{val.title}</h3>
              <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">{val.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Open Roles */}
      <section id="open-roles" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          2. Open Roles
        </h2>
        <div className="space-y-3">
          {OPEN_ROLES.map((role) => (
            <Card
              key={role.title}
              className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="primary" size="sm">{role.department}</Badge>
                  <Badge variant="outline" size="sm">{role.location}</Badge>
                  <span className="text-xs text-on-surface-variant">{role.type}</span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-on-surface">{role.title}</h3>
                <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">{role.summary}</p>
              </div>
              <a
                href={`mailto:${supportEmail}?subject=${encodeURIComponent(`Application: ${role.title}`)}`}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-primary/40 text-primary hover:bg-primary/10 text-xs font-semibold transition-colors shrink-0"
              >
                <span>Apply via Email</span>
                <Icons.ChevronRight size={14} />
              </a>
            </Card>
          ))}
        </div>
      </section>

      {/* How to Apply */}
      <section id="apply" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          3. General Applications
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Don&apos;t see an exact match? Send your portfolio, GitHub, or resume to{" "}
          <a href={`mailto:${supportEmail}`} className="text-primary hover:underline font-semibold">
            {supportEmail}
          </a>{" "}
          with a short note on what you&apos;d love to build for digital creators. Applicant data is processed solely for recruiting in accordance with our Privacy Policy.
        </p>
      </section>

      {/* Equal Opportunity */}
      <section id="eeo" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          4. Equal Opportunity Statement
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          {brandName} is an equal opportunity employer. We evaluate all qualified applicants without regard to race, color, religion, gender, gender identity, sexual orientation, national origin, disability, age, or veteran status.
        </p>
      </section>
    </InfoPageShell>
  );
};

export default CareersPage;
