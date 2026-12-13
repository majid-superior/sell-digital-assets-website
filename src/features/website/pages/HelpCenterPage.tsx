// src/features/website/pages/HelpCenterPage.tsx
import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Icons } from "@/lib/icons/index.ts";
import { Card, Input } from "@/components/ui/index.ts";
import { InfoPageShell } from "@/features/website/components/InfoPageShell.tsx";
import { useOrganization } from "@/hooks/useOrganization.ts";

interface HelpFaqItem {
  id: string;
  category: "Buying & Downloads" | "Licensing" | "Refunds & Disputes" | "Creators & Payouts" | "Account & Security";
  question: string;
  answer: string;
}

const HELP_FAQS: HelpFaqItem[] = [
  {
    id: "expired-link",
    category: "Buying & Downloads",
    question: "My download link expired after 15 minutes. Did I lose my purchase?",
    answer:
      "No. For anti-piracy security, individual signed download URLs expire after 15 minutes, but your purchase remains permanently in your Buyer Library. Navigate to Dashboard → Buyer Portal → Downloads and click Download to generate a fresh signed link.",
  },
  {
    id: "license-difference",
    category: "Licensing",
    question: "Which license tier do I need for client work or a SaaS product?",
    answer:
      "Use the Standard License for personal or non-commercial projects. Use the Commercial License for unlimited client work and business marketing materials. If you are embedding the asset inside a SaaS application, mobile app, or commercial game distributed to end users, you need the Extended Enterprise License.",
  },
  {
    id: "refund-eligibility",
    category: "Refunds & Disputes",
    question: "When am I eligible for a refund on a digital asset?",
    answer:
      "Because digital files cannot be returned once downloaded, sales are final after download access unless: (1) the archive is corrupt, incomplete, or technically broken and the creator does not fix it within 72 hours; (2) the deliverable materially contradicts the product listing; or (3) a duplicate payment gateway charge occurred.",
  },
  {
    id: "open-dispute",
    category: "Refunds & Disputes",
    question: "How do I open a dispute if a creator does not respond?",
    answer:
      "If you encounter a technical defect or missing file, first contact the creator. If the issue is unresolved after 72 hours, open a formal ticket from Dashboard → Buyer Portal → Disputes with your order ID and screenshots/logs of the issue.",
  },
  {
    id: "creator-payout-timing",
    category: "Creators & Payouts",
    question: "When do my creator earnings become available for payout?",
    answer:
      "Completed sales enter a standard 14-day fraud and chargeback clearance window. Once cleared and your available balance meets the minimum payout threshold, funds are disbursed on the next scheduled payout cycle after tax/KYC verification.",
  },
  {
    id: "upload-limits",
    category: "Creators & Payouts",
    question: "What are the file size limits for uploading assets?",
    answer:
      "Showcase images (cover thumbnails and gallery screenshots) support PNG, JPG, and WebP up to 10 MB each. Deliverable packages support ZIP, TAR.GZ, and 7Z archives up to 500 MB per asset.",
  },
  {
    id: "dmca-takedown",
    category: "Account & Security",
    question: "How do I report copyright infringement or a DMCA violation?",
    answer:
      "Send a written DMCA notice identifying the copyrighted work, the exact infringing marketplace URL, your legal contact details, and a good-faith statement to our designated DMCA agent listed in our Terms of Service.",
  },
  {
    id: "data-privacy",
    category: "Account & Security",
    question: "Can I opt out of analytics or request account data deletion?",
    answer:
      "Yes. You can toggle optional first-party telemetry directly on our Privacy Policy page at any time, and you may request data export or account erasure under GDPR/CCPA by contacting our compliance desk.",
  },
];

const CATEGORIES = [
  "All",
  "Buying & Downloads",
  "Licensing",
  "Refunds & Disputes",
  "Creators & Payouts",
  "Account & Security",
] as const;

export const HelpCenterPage: React.FC = () => {
  const { organization } = useOrganization();
  const brandName = organization?.shortName ?? organization?.name ?? "AssetDrop";
  const supportEmail = organization?.supportEmail ?? "support@selldigitalassets.com";

  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [openId, setOpenId] = useState<string | null>(HELP_FAQS[0].id);

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HELP_FAQS.filter((item) => {
      const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
      const matchesQuery =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [query, selectedCategory]);

  return (
    <InfoPageShell
      badgeLabel="Support"
      badgeIcon={<Icons.HelpCircle size={13} />}
      secondaryBadge="Buyer & Creator Help"
      title={`${brandName} Help Center`}
      subtitle="Search answers to common questions about signed downloads, digital asset licensing, refunds, creator payouts, and account security."
      relatedLinks={[
        { label: "Documentation", href: "/docs" },
        { label: "Licensing Agreement", href: "/licenses" },
        { label: "Security & Trust", href: "/security" },
      ]}
    >
      {/* Search & Category Filter */}
      <Card className="p-4 sm:p-6 rounded-2xl bg-surface-container/40 border border-outline-variant/30 space-y-4">
        <div className="relative">
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search help articles (e.g., download link, refund, license, payout)..."
            aria-label="Search help articles"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-primary text-on-primary"
                    : "bg-surface border border-outline-variant/30 text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </Card>

      {/* FAQ Accordion */}
      <section className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          Frequently Asked Questions
        </h2>

        {filteredFaqs.length === 0 ? (
          <Card className="p-6 rounded-2xl bg-surface border border-outline-variant/30 text-center space-y-2">
            <Icons.NoResults size={24} className="mx-auto text-on-surface-variant" />
            <p className="text-sm font-semibold text-on-surface">No matching help articles found</p>
            <p className="text-xs text-on-surface-variant">
              Try a different keyword or reach out directly to our support team below.
            </p>
          </Card>
        ) : (
          <div className="space-y-2.5">
            {filteredFaqs.map((item) => {
              const isOpen = openId === item.id;
              return (
                <Card
                  key={item.id}
                  className="rounded-2xl bg-surface border border-outline-variant/30 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    aria-expanded={isOpen}
                    className="w-full p-4 sm:p-5 text-left flex items-start justify-between gap-4 cursor-pointer hover:bg-surface-container/30 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                        {item.category}
                      </span>
                      <h3 className="text-sm sm:text-base font-bold text-on-surface">
                        {item.question}
                      </h3>
                    </div>
                    <Icons.ChevronDown
                      size={18}
                      className={`text-on-surface-variant shrink-0 mt-1 transition-transform duration-150 ${
                        isOpen ? "rotate-180 text-primary" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-0 text-xs sm:text-sm text-on-surface-variant leading-relaxed border-t border-outline-variant/15">
                      <p className="pt-3">{item.answer}</p>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Direct Support Channels */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4 sm:p-6 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
          <div className="flex items-center gap-2">
            <Icons.Mail size={18} className="text-primary" />
            <h3 className="font-bold text-sm text-on-surface">Direct Email Support</h3>
          </div>
          <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
            Need help with an order, invoice, or creator account? Email our support engineers at{" "}
            <a href={`mailto:${supportEmail}`} className="text-primary hover:underline font-semibold break-all">
              {supportEmail}
            </a>
            . Typical response time is within 1 business day.
          </p>
        </Card>

        <Card className="p-4 sm:p-6 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
          <div className="flex items-center gap-2">
            <Icons.Security size={18} className="text-secondary" />
            <h3 className="font-bold text-sm text-on-surface">Legal, DMCA &amp; Privacy Requests</h3>
          </div>
          <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
            For copyright takedowns, GDPR/CCPA data requests, or security vulnerability disclosures, review our{" "}
            <Link to="/terms" className="text-primary hover:underline font-medium">
              Terms of Service
            </Link>
            ,{" "}
            <Link to="/privacy" className="text-primary hover:underline font-medium">
              Privacy Policy
            </Link>
            , and{" "}
            <Link to="/security" className="text-primary hover:underline font-medium">
              Security &amp; Trust
            </Link>{" "}
            pages.
          </p>
        </Card>
      </section>
    </InfoPageShell>
  );
};

export default HelpCenterPage;
