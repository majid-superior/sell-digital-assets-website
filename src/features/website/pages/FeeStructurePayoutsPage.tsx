// src/features/website/pages/FeeStructurePayoutsPage.tsx
import React from "react";
import { Icons } from "@/lib/icons/index.ts";
import { Badge, Card } from "@/components/ui/index.ts";
import { InfoPageShell } from "@/features/website/components/InfoPageShell.tsx";
import { useOrganization } from "@/hooks/useOrganization.ts";

export const FeeStructurePayoutsPage: React.FC = () => {
  const { organization } = useOrganization();
  const brandName = organization?.shortName ?? organization?.name ?? "AssetDrop";
  const feePercentage = organization?.feePercentage ?? 10;
  const creatorShare = Math.max(0, 100 - feePercentage);
  const currencySymbol = organization?.currencySymbol ?? "$";
  const defaultCurrency = organization?.defaultCurrency ?? "USD";
  const minPayout = organization?.minPayout ?? 50;

  return (
    <InfoPageShell
      badgeLabel="Creator Economics"
      badgeIcon={<Icons.Wallet size={13} />}
      secondaryBadge={`${defaultCurrency} Settlement`}
      title="Fee Structure & Creator Payouts"
      subtitle={`Transparent commission splits, payout schedules, fraud-clearance holds, and tax compliance rules for sellers operating on ${brandName}.`}
      toc={[
        { id: "commission-split", label: "Commission Split" },
        { id: "payout-schedule", label: "Payout Schedule & Thresholds" },
        { id: "holds-refunds", label: "Clearance Holds & Refunds" },
        { id: "tax-compliance", label: "Taxes & Reporting" },
      ]}
      relatedLinks={[
        { label: "Become a Creator", href: "/become-a-creator" },
        { label: "Seller Handbook", href: "/seller-handbook" },
        { label: "Terms of Service", href: "/terms" },
      ]}
      showLegalNotice
    >
      {/* Revenue Breakdown */}
      <section id="commission-split" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          1. Transparent Commission &amp; Fee Breakdown
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          There are no monthly listing fees or upload charges. {brandName} only earns when you make a verified sale.
        </p>

        <div className="overflow-x-auto w-full overscroll-x-contain rounded-2xl border border-outline-variant/30 bg-surface">
          <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[540px]">
            <thead>
              <tr className="border-b border-outline-variant/30 bg-surface-container/50 text-xs uppercase tracking-wider text-on-surface-variant">
                <th className="py-3 px-4">Fee Component</th>
                <th className="py-3 px-4">Rate / Value</th>
                <th className="py-3 px-4">What It Covers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-on-surface-variant">
              <tr>
                <td className="py-3 px-4 font-semibold text-on-surface">Creator Net Share</td>
                <td className="py-3 px-4">
                  <Badge variant="primary" size="sm">{creatorShare}%</Badge>
                </td>
                <td className="py-3 px-4">Credited directly to your seller ledger per net completed sale.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-on-surface">Platform Marketplace Fee</td>
                <td className="py-3 px-4 font-mono font-semibold text-on-surface">{feePercentage}%</td>
                <td className="py-3 px-4">Global CDN storage, signed download delivery, license key issuance, anti-piracy auditing, and discovery.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-on-surface">Listing &amp; Hosting Fee</td>
                <td className="py-3 px-4 font-mono font-semibold text-success">{currencySymbol}0.00</td>
                <td className="py-3 px-4">Free unlimited storefront listings up to 500 MB per deliverable package.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-on-surface">Payment Processing</td>
                <td className="py-3 px-4">Gateway Standard</td>
                <td className="py-3 px-4">Card/bank gateway fees (typically 2.9% + {currencySymbol}0.30) or payout transfer fees, deducted transparently on settlement statements.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Payout Schedule */}
      <section id="payout-schedule" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          2. Payout Thresholds, Methods &amp; Timing
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <h3 className="font-bold text-sm text-on-surface flex items-center gap-1.5">
              <Icons.Wallet size={16} className="text-primary" /> Minimum Threshold
            </h3>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              Cleared balances reaching <strong>{currencySymbol}{minPayout} {defaultCurrency}</strong> or more become eligible for scheduled disbursement.
            </p>
          </Card>
          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <h3 className="font-bold text-sm text-on-surface flex items-center gap-1.5">
              <Icons.CreditCard size={16} className="text-secondary" /> Settlement Cycle
            </h3>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              Payouts are processed bi-weekly or monthly via supported payout rails (bank transfer / ACH / SEPA / connected payout provider) once KYC verification is complete.
            </p>
          </Card>
          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <h3 className="font-bold text-sm text-on-surface flex items-center gap-1.5">
              <Icons.Receipt size={16} className="text-success" /> Coupon Discounts
            </h3>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              Commission is calculated on the final discounted sale price paid by the buyer after valid seller coupons are applied.
            </p>
          </Card>
        </div>
      </section>

      {/* Holds & Refunds */}
      <section id="holds-refunds" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          3. Clearance Holds, Chargebacks &amp; Refund Adjustments
        </h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <li><strong>14-Day Fraud Clearance Window</strong>: Net earnings from each order remain in a pending state for up to 14 calendar days to cover payment settlement, buyer defect verification, and chargeback risk.</li>
          <li><strong>Approved Refunds</strong>: If a buyer receives an approved refund due to a corrupt archive, missing advertised files, or unresolved technical defect, the corresponding creator share is reversed from your seller balance.</li>
          <li><strong>Chargebacks &amp; Dispute Holds</strong>: Disputed transactions are held pending resolution. Repeated high chargeback rates or confirmed IP violations may trigger extended rolling reserves or payout suspension.</li>
        </ul>
      </section>

      {/* Taxes */}
      <section id="tax-compliance" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          4. Tax Responsibility, VAT &amp; Withholding Compliance
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Creators operate as independent contractors and are solely responsible for reporting and remitting income taxes in their local jurisdiction. Where required by law, {brandName} may collect applicable digital goods VAT/GST/sales tax at checkout and request tax documentation (such as IRS Form W-9 for US creators or Form W-8BEN/W-8BEN-E for international creators) before releasing payouts. Failure to provide valid tax forms may result in statutory backup withholding.
        </p>
      </section>
    </InfoPageShell>
  );
};

export default FeeStructurePayoutsPage;
