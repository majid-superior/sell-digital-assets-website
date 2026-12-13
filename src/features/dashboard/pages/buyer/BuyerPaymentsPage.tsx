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
  Spinner,
} from "@/components/ui/index.ts";
import { paymentService } from "@/services/v1/paymentService.ts";
import { queryKeys } from "@/services/queryKeys.ts";
import { formatCurrency } from "@/utils/currency.ts";

export const BuyerPaymentsPage: React.FC = () => {
  const [page, setPage] = useState(1);

  const { data, isLoading, refetch } = useQuery({
    queryKey: queryKeys.payments.buyerTransactions({ page }),
    queryFn: () => paymentService.getBuyerTransactions({ page, limit: 20 }),
  });

  const transactions = data?.items || [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-outline-variant/25 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Payment Transactions
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Complete history of your Stripe, PayPal, and Bank Transfer payment transactions.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void refetch()} className="cursor-pointer shrink-0">
          Refresh
        </Button>
      </div>

      <Card className="border-outline-variant/30">
        <CardHeader className="p-5 border-b border-outline-variant/20">
          <CardTitle className="text-base font-bold">
            Transactions ({pagination?.total ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-14 gap-3 text-on-surface-variant">
              <Spinner size="md" /> Loading payment transactions...
            </div>
          ) : transactions.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={<Icons.CreditCard size={28} />}
                title="No Payment Transactions"
                description="All your gateway checkout, capture, and refund transactions will be logged here."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-outline-variant/20 bg-surface-container/50 text-[11px] uppercase tracking-wider text-on-surface-variant">
                    <th className="py-3 px-4">Order #</th>
                    <th className="py-3 px-4">Gateway</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Reference</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/15">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-surface-container/40">
                      <td className="py-3.5 px-4 font-mono font-bold text-xs text-on-surface">
                        {tx.order_number || "—"}
                      </td>
                      <td className="py-3.5 px-4 text-xs uppercase font-semibold">
                        {tx.provider_code}
                      </td>
                      <td className="py-3.5 px-4 text-xs capitalize text-on-surface-variant">
                        {tx.transaction_type.replace(/_/g, " ")}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-on-surface-variant max-w-48 truncate">
                        {tx.external_payment_id || tx.external_session_id || "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-on-surface">
                        {formatCurrency(tx.amount, tx.currency_code)}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant={
                            tx.status === "succeeded"
                              ? "success"
                              : tx.status === "pending" || tx.status === "initiated"
                                ? "warning"
                                : tx.status === "refunded"
                                  ? "secondary"
                                  : "error"
                          }
                          size="sm"
                        >
                          {tx.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-on-surface-variant">
                        {new Date(tx.created_at).toLocaleDateString()}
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
              <div className="flex gap-2">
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

export default BuyerPaymentsPage;
