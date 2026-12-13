// src/features/website/pages/CommunityPage.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Icons } from "@/lib/icons/index.ts";
import { Card } from "@/components/ui/index.ts";
import { InfoPageShell } from "@/features/website/components/InfoPageShell.tsx";
import { useOrganization } from "@/hooks/useOrganization.ts";

export const CommunityPage: React.FC = () => {
  const { organization } = useOrganization();
  const brandName = organization?.shortName ?? organization?.name ?? "AssetDrop";
  const supportEmail = organization?.supportEmail ?? "support@selldigitalassets.com";

  return (
    <InfoPageShell
      badgeLabel="Community"
      badgeIcon={<Icons.Users size={13} />}
      secondaryBadge="Creators & Builders"
      title={`${brandName} Creator & Developer Community`}
      subtitle="Connect with UI/UX designers, 3D artists, indie game developers, and frontend engineers building and licensing digital assets worldwide."
      toc={[
        { id: "spaces", label: "Community Channels" },
        { id: "code-of-conduct", label: "Code of Conduct" },
        { id: "ip-respect", label: "IP & Feedback Etiquette" },
        { id: "reporting", label: "Reporting & Moderation" },
      ]}
      relatedLinks={[
        { label: "Creator Guidelines", href: "/creator-guidelines" },
        { label: "Help Center", href: "/help" },
        { label: "Become a Creator", href: "/become-a-creator" },
      ]}
    >
      {/* Community Spaces */}
      <section id="spaces" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          1. Where Builders Collaborate
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <div className="flex items-center gap-2">
              <Icons.Sparkles size={18} className="text-primary" />
              <h3 className="font-bold text-sm text-on-surface">Asset Showcases</h3>
            </div>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              Share work-in-progress UI kits, 3D shaders, and templates to collect peer feedback before publishing to the main catalog.
            </p>
          </Card>

          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <div className="flex items-center gap-2">
              <Icons.Github size={18} className="text-on-surface" />
              <h3 className="font-bold text-sm text-on-surface">Open-Source &amp; SDKs</h3>
            </div>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              Collaborate on starter boilerplates, license verification helpers, and integration examples alongside other platform engineers.
            </p>
          </Card>

          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <div className="flex items-center gap-2">
              <Icons.TrendingUp size={18} className="text-success" />
              <h3 className="font-bold text-sm text-on-surface">Creator Roundtables</h3>
            </div>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              Exchange pricing benchmarks, launch playbooks, and category demand insights with verified marketplace sellers.
            </p>
          </Card>
        </div>
      </section>

      {/* Code of Conduct */}
      <section id="code-of-conduct" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          2. Community Code of Conduct
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          We are committed to fostering a welcoming, safe, and professional environment for all members regardless of experience level, background, or identity. Participation in any {brandName} forum, review section, or event requires:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-on-surface-variant leading-relaxed">
          <li><strong>Respectful Communication</strong>: Critique the craft constructively, never the creator. Harassment, hate speech, doxxing, or personal attacks result in immediate removal.</li>
          <li><strong>No Spam or Soliciting</strong>: Do not spam unsolicited affiliate links, off-platform payment offers, or automated promotional messages.</li>
          <li><strong>Honest Reviews</strong>: Asset ratings and reviews must reflect genuine buyer experiences. Coordinated review bombing or paid fake reviews violate our <Link to="/terms" className="text-primary hover:underline font-medium">Terms of Service</Link>.</li>
        </ul>
      </section>

      {/* IP Respect */}
      <section id="ip-respect" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          3. Respecting Intellectual Property
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Sharing paid deliverables, redistributing single-user license keys, or requesting pirated copies of commercial digital assets in community spaces is strictly prohibited and will result in permanent suspension of both buyer and seller privileges.
        </p>
      </section>

      {/* Reporting */}
      <section id="reporting" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          4. Reporting Violations &amp; Moderation
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          If you witness harassment, suspected asset theft, or abusive behavior, report it confidentially to our moderation team at{" "}
          <a href={`mailto:${supportEmail}`} className="text-primary hover:underline font-semibold">
            {supportEmail}
          </a>{" "}
          with relevant links or screenshots. All reports are reviewed promptly and treated with strict confidentiality.
        </p>
      </section>
    </InfoPageShell>
  );
};

export default CommunityPage;
