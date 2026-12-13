import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Icons } from "@/lib/icons/index.ts";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
} from "@/components/ui/index.ts";
import { paymentService, type SellerFinanceSummary } from "@/services/v1/paymentService.ts";
import { queryKeys } from "@/services/queryKeys.ts";
import { formatCurrency } from "@/utils/currency.ts";

export const SellerOverviewPage: React.FC = () => {
  const { data: summary, isLoading, refetch } = useQuery<SellerFinanceSummary>({
    queryKey: queryKeys.payments.sellerSummary(),
    queryFn: () => paymentService.getSellerFinanceSummary(),
  });

  const currency = summary?.currency?.code;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-outline-variant/25 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <Badge variant="primary" size="sm">
              Seller Finance Overview
            </Badge>
            {summary && (
              <Badge
                variant={summary.isCustomCommissionRate ? "secondary" : "outline"}
                size="sm"
              >
                Platform Cutoff: {summary.appliedCommissionRate}%
                {summary.isCustomCommissionRate ? " (Custom Rate)" : " (Standard)"}
              </Badge>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Revenue & Deductions Overview
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Track total buyer payments received for your digital assets, platform commission deductions, and your net earnings ready for payout.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link to="/dashboard/seller/sales">
            <Button variant="outline" size="sm" leftIcon={<Icons.TrendingUp size={15} />} className="cursor-pointer">
              Sales Ledger
            </Button>
          </Link>
          <Link to="/dashboard/seller/payouts">
            <Button variant="primary" size="sm" leftIcon={<Icons.Wallet size={15} />} className="cursor-pointer">
              Payouts
            </Button>
          </Link>
        </div>
      </div>

      {/* 4 Primary Financial Split KPI Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-5 space-y-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-36" />
              <Skeleton className="h-3 w-40" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <Card className="border-outline-variant/30">
            <CardHeader className="p-5 pb-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Total Payment Received
                </span>
                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                  <Icons.CreditCard size={18} />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <div className="text-2xl font-extrabold text-on-surface">
                {formatCurrency(summary?.totalPaymentReceived ?? 0, currency)}
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                Across {summary?.totalSalesCount ?? 0} completed sale
                {(summary?.totalSalesCount ?? 0) === 1 ? "" : "s"}
              </p>
            </CardContent>
          </Card>

          <Card className="border-outline-variant/30">
            <CardHeader className="p-5 pb-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Platform Deduction
                </span>
                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <Icons.Receipt size={18} />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                −{formatCurrency(summary?.totalPlatformDeduction ?? 0, currency)}
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {summary?.effectiveDeductionPercent ?? summary?.appliedCommissionRate ?? 5}% platform commission fee
              </p>
            </CardContent>
          </Card>

          <Card className="border-emerald-500/30 bg-emerald-500/5">
            <CardHeader className="p-5 pb-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Your Net Earnings
                </span>
                <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <Icons.TrendingUp size={18} />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(summary?.totalNetEarnings ?? 0, currency)}
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                Total payment minus platform deduction
              </p>
            </CardContent>
          </Card>

          <Card className="border-outline-variant/30">
            <CardHeader className="p-5 pb-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Available to Withdraw
                </span>
                <div className="p-2 rounded-lg bg-secondary/10 text-secondary">
                  <Icons.Wallet size={18} />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <div className="text-2xl font-extrabold text-on-surface">
                {formatCurrency(summary?.availableBalance ?? 0, currency)}
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                Paid out: {formatCurrency(summary?.totalPaidOut ?? 0, currency)} • Min:{" "}
                {formatCurrency(summary?.payoutMinimum ?? 50, currency)}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Visual Split Formula Banner */}
      {summary && (
        <Card className="border-outline-variant/25">
          <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-on-surface">
                Transparent Earnings Breakdown
              </h2>
              <p className="text-xs text-on-surface-variant">
                Every buyer payment goes through platform checkout. The platform automatically deducts{" "}
                <strong className="text-on-surface">{summary.appliedCommissionRate}%</strong> and credits{" "}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {(100 - summary.appliedCommissionRate).toFixed(2).replace(/\.00$/, "")}%
                </strong>{" "}
                directly to your seller balance.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs shrink-0">
              <div className="px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/20">
                <span className="text-on-surface-variant block">Processing Payouts</span>
                <strong className="text-on-surface">
                  {formatCurrency(summary.processingPayouts, currency)}
                </strong>
              </div>
              <div className="px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/20">
                <span className="text-on-surface-variant block">Pending Orders</span>
                <strong className="text-on-surface">
                  {formatCurrency(summary.pendingBalance, currency)}
                </strong>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void refetch()}
                className="cursor-pointer"
              >
                Refresh
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Sales with Deduction Split */}
      <Card className="border-outline-variant/30">
        <CardHeader className="p-5 border-b border-outline-variant/20 flex flex-row items-center justify-between">
          <CardTitle className="text-base font-bold">Recent Sales & Deductions</CardTitle>
          <Link
            to="/dashboard/seller/sales"
            className="text-xs font-semibold text-primary hover:underline"
          >
            View All Sales →
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {!summary || summary.recentSales.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={<Icons.TrendingUp size={26} />}
                title="No Sales Yet"
                description="As soon as buyers purchase your published assets, you will see the full payment, platform fee deduction, and your net earnings here."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-outline-variant/20 bg-surface-container/50 text-[11px] uppercase tracking-wider text-on-surface-variant">
                    <th className="py-3 px-4">Order / Asset</th>
                    <th className="py-3 px-4">Buyer</th>
                    <th className="py-3 px-4 text-right">Total Payment</th>
                    <th className="py-3 px-4 text-right">Platform Deduction</th>
                    <th className="py-3 px-4 text-right">Your Net Earning</th>
                    <th className="py-3 px-4">Payout Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/15">
                  {summary.recentSales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-surface-container/40">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-on-surface text-xs">
                          {sale.asset_title}
                        </div>
                        <div className="text-[11px] text-on-surface-variant font-mono">
                          {sale.order_number} •{" "}
                          <span className="capitalize">{sale.license_tier_type}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-on-surface-variant">
                        {sale.buyer_name || "Customer"}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-on-surface">
                        {formatCurrency(sale.net_amount, sale.currency_code || currency)}
                      </td>
                      <td className="py-3 px-4 text-right text-amber-600 dark:text-amber-400 font-semibold">
                        −{formatCurrency(sale.platform_fee_amount, sale.currency_code || currency)}{" "}
                        <span className="text-[10px] opacity-80">({sale.platform_fee_rate}%)</span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(sale.seller_earning_amount, sale.currency_code || currency)}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            sale.payout_status === "paid"
                              ? "success"
                              : sale.payout_status === "available"
                                ? "primary"
                                : sale.payout_status === "refunded"
                                  ? "error"
                                  : "warning"
                          }
                          size="sm"
                        >
                          {sale.payout_status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SellerOverviewPage;
