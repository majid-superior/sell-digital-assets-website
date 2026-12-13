import React from "react";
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

export const BuyerRefundsPage: React.FC = () => {
  const { data, isLoading, refetch } = useQuery({
    queryKey: queryKeys.payments.buyerRefunds(),
    queryFn: () => paymentService.getBuyerRefunds({ limit: 30 }),
  });

  const refunds = data?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-outline-variant/25 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Refund Requests
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Track the review status of your refund requests submitted from your Orders page.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void refetch()} className="cursor-pointer shrink-0">
          Refresh
        </Button>
      </div>

      <Card className="border-outline-variant/30">
        <CardHeader className="p-5 border-b border-outline-variant/20">
          <CardTitle className="text-base font-bold">Submitted Refunds ({refunds.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-14 gap-3 text-on-surface-variant">
              <Spinner size="md" /> Loading refund requests...
            </div>
          ) : refunds.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={<Icons.RotateCcw size={28} />}
                title="No Refund Requests"
                description="If you ever have an issue with a purchased asset, open My Orders and click Request Refund."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-outline-variant/20 bg-surface-container/50 text-[11px] uppercase tracking-wider text-on-surface-variant">
                    <th className="py-3 px-4">Refund / Order</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Admin Notes</th>
                    <th className="py-3 px-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/15">
                  {refunds.map((r) => (
                    <tr key={r.id} className="hover:bg-surface-container/40">
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-xs text-on-surface">
                          {r.refund_number}
                        </div>
                        <div className="text-[11px] text-on-surface-variant">
                          Order: {r.order_number || "—"}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs capitalize">
                        {r.reason.replace(/_/g, " ")}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-on-surface">
                        {formatCurrency(r.amount, r.currency_code)}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant={
                            r.status === "refunded" || r.status === "approved"
                              ? "success"
                              : r.status === "requested" || r.status === "under_review"
                                ? "warning"
                                : "error"
                          }
                          size="sm"
                        >
                          {r.status.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-on-surface-variant max-w-xs">
                        {r.admin_notes || "—"}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-on-surface-variant">
                        {new Date(r.created_at).toLocaleDateString()}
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

export default BuyerRefundsPage;
