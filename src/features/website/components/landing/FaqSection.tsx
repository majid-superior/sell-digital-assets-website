// src/features/website/components/landing/FaqSection.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Icons } from "@/lib/icons/index.ts";

interface FaqItem {
  id: string;
  topic: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq-licensing",
    topic: "Licensing",
    question: "What is the difference between Personal, Commercial, and Extended licenses?",
    answer:
      "A Personal license covers non-commercial and personal projects. A Commercial license allows use in client work, websites, marketing, and commercial products. An Extended license adds rights for end-products distributed for resale, SaaS products, or high-volume commercial distribution. Exact tier terms are shown on every asset page before checkout.",
  },
  {
    id: "faq-downloads",
    topic: "Downloads",
    question: "How do I access my purchased assets and license keys?",
    answer:
      "Immediately after checkout, your files and license details become available in your account Dashboard. You can re-download purchased versions anytime from your Download History without paying again.",
  },
  {
    id: "faq-formats",
    topic: "Formats & Quality",
    question: "What file formats and quality standards do assets follow?",
    answer:
      "Every creator submission goes through quality review before publishing. Depending on the category, packages include production-ready source files such as Figma/UI kits, code templates, Blender/Unity 3D assets, high-resolution graphics, video, audio, or documentation—clearly listed in each asset's technical specifications.",
  },
  {
    id: "faq-free-assets",
    topic: "Free Assets",
    question: "How do free digital assets work?",
    answer:
      "Select creators publish free assets so you can test quality before purchasing paid packs. Simply sign in to download any free asset; each download still includes clear license terms listed on the asset page.",
  },
  {
    id: "faq-selling",
    topic: "Creators",
    question: "How can I sell my own digital assets on the marketplace?",
    answer:
      "Sign up or visit our Become a Creator page to activate your Seller Studio. From there you can upload digital packages, configure Personal, Commercial, and Extended pricing tiers, customize your public storefront, and track downloads and payouts in real time.",
  },
];

export const FaqSection: React.FC = () => {
  return (
    <section className="space-y-6 sm:space-y-8 py-8 sm:py-12 border-t border-outline-variant/20">
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
          <Icons.HelpCircle size={14} />
          <span>Got Questions?</span>
        </div>
        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-on-surface">
          Frequently Asked Questions
        </h2>
        <p className="text-xs sm:text-sm text-on-surface-variant">
          Everything you need to know about licensing, instant downloads, file quality, and selling on our marketplace.
        </p>
      </div>

      {/* Accordion List using native <details name="faq"> for exclusive accessible disclosures */}
      <div className="max-w-3xl mx-auto space-y-3.5">
        {FAQ_ITEMS.map((item, index) => (
          <details
            key={item.id}
            name="landing-faq"
            open={index === 0}
            className="group rounded-2xl bg-surface border border-outline-variant/30 hover:border-outline-variant/60 transition-colors duration-150 shadow-2xs open:shadow-md open:border-primary/40 overflow-hidden"
          >
            <summary className="flex items-center justify-between p-4 sm:p-5 text-sm sm:text-base font-bold text-on-surface cursor-pointer select-none list-none group-open:text-primary transition-colors">
              <span className="flex items-center gap-3 pr-4">
                <span className="px-2 py-0.5 rounded-md bg-surface-container text-on-surface-variant text-[11px] font-semibold shrink-0 uppercase tracking-wide">
                  {item.topic}
                </span>
                <span className="text-balance">{item.question}</span>
              </span>
              <Icons.ChevronDown
                size={18}
                className="text-on-surface-variant shrink-0 transition-transform duration-300 group-open:rotate-180 group-open:text-primary"
              />
            </summary>

            <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-1 text-xs sm:text-sm text-on-surface-variant leading-relaxed border-t border-outline-variant/10">
              <p>{item.answer}</p>
            </div>
          </details>
        ))}
      </div>

      {/* Bottom contact CTA */}
      <div className="text-center pt-2">
        <p className="text-xs text-on-surface-variant">
          Still have questions? Check out our{" "}
          <Link to="/help" className="text-primary font-semibold hover:underline">
            Help Center
          </Link>{" "}
          or read our full{" "}
          <Link to="/licenses" className="text-primary font-semibold hover:underline">
            Licensing Agreement
          </Link>
          .
        </p>
      </div>
    </section>
  );
};

export default FaqSection;

