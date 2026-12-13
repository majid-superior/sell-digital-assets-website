import React, { useState } from "react";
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
  Input,
  Spinner,
} from "@/components/ui/index.ts";
import { paymentService } from "@/services/v1/paymentService.ts";
import { queryKeys } from "@/services/queryKeys.ts";
import { formatCurrency } from "@/utils/currency.ts";

export const SellerSalesPage: React.FC = () => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [payoutStatusFilter, setPayoutStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: queryKeys.payments.sellerSales({
      page,
      status: statusFilter,
      payoutStatus: payoutStatusFilter,
      search,
    }),
    queryFn: () =>
      paymentService.getSellerSales({
        page,
        limit: 15,
        status: statusFilter,
        payoutStatus: payoutStatusFilter,
        search,
      }),
  });

  const sales = data?.items || [];
  const summary = data?.summary;
  const pagination = data?.pagination;
  const currency = summary?.currency?.code;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-outline-variant/25 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Sales & Commission Deductions
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Detailed item-by-item ledger showing complete buyer payment, exact platform commission deducted, and your net earning.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          isLoading={isFetching}
          className="cursor-pointer shrink-0"
        >
          Refresh
        </Button>
      </div>

      {/* Summary Strip */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-4 border-outline-variant/30">
            <span className="text-xs font-semibold uppercase text-on-surface-variant block">
              Total Buyer Payments
            </span>
            <div className="text-2xl font-extrabold text-on-surface mt-1">
              {formatCurrency(summary.totalPaymentReceived, currency)}
            </div>
          </Card>

          <Card className="p-4 border-amber-500/30 bg-amber-500/5">
            <span className="text-xs font-semibold uppercase text-amber-700 dark:text-amber-400 block">
              Deducted by Platform ({summary.appliedCommissionRate}%)
            </span>
            <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
              −{formatCurrency(summary.totalPlatformDeduction, currency)}
            </div>
          </Card>

          <Card className="p-4 border-emerald-500/30 bg-emerald-500/5">
            <span className="text-xs font-semibold uppercase text-emerald-700 dark:text-emerald-400 block">
              Your Net Seller Earnings
            </span>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
              {formatCurrency(summary.totalNetEarnings, currency)}
            </div>
          </Card>
        </div>
      )}

      {/* Sales Table Card */}
      <Card className="border-outline-variant/30">
        <CardHeader className="p-5 border-b border-outline-variant/20">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <CardTitle className="text-base font-bold">
              Sales Ledger ({pagination?.total ?? 0})
            </CardTitle>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-full sm:w-56">
                <Input
                  placeholder="Search order #, asset, buyer..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  leftIcon={<Icons.Search size={15} />}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter order status"
                className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest px-3 py-2 text-xs font-medium text-on-surface cursor-pointer"
              >
                <option value="all">All Order Status</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="refunded">Refunded</option>
              </select>

              <select
                value={payoutStatusFilter}
                onChange={(e) => {
                  setPayoutStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter payout status"
                className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest px-3 py-2 text-xs font-medium text-on-surface cursor-pointer"
              >
                <option value="all">All Payout Status</option>
                <option value="available">Available</option>
                <option value="processing">Processing</option>
                <option value="paid">Paid Out</option>
                <option value="pending">Pending</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-14 gap-3 text-on-surface-variant">
              <Spinner size="md" />
              <span className="text-sm">Loading sales ledger...</span>
            </div>
          ) : sales.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={<Icons.TrendingUp size={28} />}
                title="No Sales Recorded"
                description="Completed and pending purchases for your digital assets will appear here with full deduction breakdowns."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-outline-variant/20 bg-surface-container/50 text-[11px] uppercase tracking-wider text-on-surface-variant">
                    <th className="py-3 px-4">Order & Date</th>
                    <th className="py-3 px-4">Asset & License</th>
                    <th className="py-3 px-4">Buyer / Gateway</th>
                    <th className="py-3 px-4 text-right">Total Payment</th>
                    <th className="py-3 px-4 text-right">Platform Deduction</th>
                    <th className="py-3 px-4 text-right">Net Earning</th>
                    <th className="py-3 px-4">Payout</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/15">
                  {sales.map((s) => (
                    <tr key={s.id} className="hover:bg-surface-container/40">
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-xs text-on-surface">
                          {s.order_number}
                        </div>
                        <div className="text-[11px] text-on-surface-variant">
                          {new Date(s.paid_at || s.created_at).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-xs text-on-surface">
                          {s.asset_title}
                        </div>
                        <div className="text-[11px] text-on-surface-variant capitalize">
                          {s.license_tier_type} License
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-xs font-medium text-on-surface">
                          {s.buyer_name || "Buyer"}
                        </div>
                        <div className="text-[11px] text-on-surface-variant uppercase">
                          {s.payment_provider}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="font-bold text-on-surface">
                          {formatCurrency(s.net_amount, s.currency_code || currency)}
                        </div>
                        {s.discount_amount > 0 && (
                          <div className="text-[10px] text-on-surface-variant">
                            Gross {formatCurrency(s.price, s.currency_code || currency)} (−
                            {formatCurrency(s.discount_amount, s.currency_code || currency)})
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="font-bold text-amber-600 dark:text-amber-400">
                          −{formatCurrency(s.platform_fee_amount, s.currency_code || currency)}
                        </div>
                        <div className="text-[10px] text-on-surface-variant">
                          Rate: {s.platform_fee_rate}%
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(s.seller_earning_amount, s.currency_code || currency)}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant={
                            s.payout_status === "paid"
                              ? "success"
                              : s.payout_status === "available"
                                ? "primary"
                                : s.payout_status === "refunded"
                                  ? "error"
                                  : "warning"
                          }
                          size="sm"
                        >
                          {s.payout_status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3.5 border-t border-outline-variant/20 text-xs">
              <span className="text-on-surface-variant">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SellerSalesPage;
