import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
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
  Label,
  Modal,
  Spinner,
} from "@/components/ui/index.ts";
import { paymentService } from "@/services/v1/paymentService.ts";
import { queryKeys } from "@/services/queryKeys.ts";
import { formatCurrency } from "@/utils/currency.ts";

export const SellerPayoutsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [notes, setNotes] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.payments.sellerPayouts({ status: statusFilter }),
    queryFn: () => paymentService.getSellerPayouts({ status: statusFilter }),
  });

  const { data: profileData } = useQuery({
    queryKey: queryKeys.payments.sellerPayoutProfile(),
    queryFn: () => paymentService.getSellerPayoutProfile(),
  });

  const requestMutation = useMutation({
    mutationFn: () =>
      paymentService.requestSellerPayout({
        method: profileData?.profile.preferred_method || "bank_transfer",
        notes: notes.trim() || undefined,
      }),
    onSuccess: (payout) => {
      toast.success("Payout Request Submitted!", {
        description: `Payout ${payout.payout_number} for ${formatCurrency(payout.amount, payout.currency_code)} has been sent to administrators.`,
      });
      setIsModalOpen(false);
      setNotes("");
      void queryClient.invalidateQueries({ queryKey: queryKeys.payments.all });
    },
    onError: (err) => {
      toast.error("Payout Request Failed", {
        description: err instanceof Error ? err.message : "Could not submit payout request.",
      });
    },
  });

  const summary = data?.summary;
  const payouts = data?.items || [];
  const currency = summary?.currency?.code;
  const hasSavedDestination =
    profileData?.profile &&
    (Boolean(profileData.profile.account_holder_name) ||
      Object.keys(profileData.profile.destination_details || {}).length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-outline-variant/25 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Seller Payouts
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Withdraw your settled net earnings (after platform commission deduction) to your configured bank, PayPal, Wise, or Stripe account.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link to="/dashboard/seller/settings/payouts">
            <Button variant="outline" size="sm" leftIcon={<Icons.Settings size={15} />} className="cursor-pointer">
              Payout Account
            </Button>
          </Link>
          <Button
            variant="primary"
            size="sm"
            disabled={!summary?.canRequestPayout}
            onClick={() => setIsModalOpen(true)}
            leftIcon={<Icons.Wallet size={15} />}
            className="cursor-pointer"
          >
            Request Payout
          </Button>
        </div>
      </div>

      {/* Balance KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="p-5 border-emerald-500/30 bg-emerald-500/5">
          <span className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400">
            Available Balance
          </span>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
            {formatCurrency(summary?.availableBalance ?? 0, currency)}
          </div>
          <span className="text-xs text-on-surface-variant block mt-1">
            Min withdrawal: {formatCurrency(summary?.payoutMinimum ?? 50, currency)}
          </span>
        </Card>

        <Card className="p-5 border-outline-variant/30">
          <span className="text-xs font-bold uppercase text-on-surface-variant">
            Processing Payouts
          </span>
          <div className="text-2xl font-extrabold text-on-surface mt-1">
            {formatCurrency(summary?.processingPayouts ?? 0, currency)}
          </div>
          <span className="text-xs text-on-surface-variant block mt-1">
            Locked for admin disbursement
          </span>
        </Card>

        <Card className="p-5 border-outline-variant/30">
          <span className="text-xs font-bold uppercase text-on-surface-variant">
            Total Paid Out
          </span>
          <div className="text-2xl font-extrabold text-on-surface mt-1">
            {formatCurrency(summary?.totalPaidOut ?? 0, currency)}
          </div>
          <span className="text-xs text-on-surface-variant block mt-1">
            Completed lifetime transfers
          </span>
        </Card>

        <Card className="p-5 border-outline-variant/30">
          <span className="text-xs font-bold uppercase text-on-surface-variant">
            Total Platform Deductions
          </span>
          <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
            −{formatCurrency(summary?.totalPlatformDeduction ?? 0, currency)}
          </div>
          <span className="text-xs text-on-surface-variant block mt-1">
            Commission rate: {summary?.appliedCommissionRate ?? 5}%
          </span>
        </Card>
      </div>

      {/* Payout History Table */}
      <Card className="border-outline-variant/30">
        <CardHeader className="p-5 border-b border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CardTitle className="text-base font-bold">Payout History</CardTitle>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter payout status"
            className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest px-3 py-2 text-xs font-medium text-on-surface cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </CardHeader>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-14 gap-3 text-on-surface-variant">
              <Spinner size="md" /> Loading payout history...
            </div>
          ) : payouts.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={<Icons.Wallet size={28} />}
                title="No Payout Requests Yet"
                description={`Once your available net earnings reach ${formatCurrency(summary?.payoutMinimum ?? 50, currency)}, click "Request Payout" to withdraw your funds.`}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-outline-variant/20 bg-surface-container/50 text-[11px] uppercase tracking-wider text-on-surface-variant">
                    <th className="py-3 px-4">Payout #</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Transfer Ref / Notes</th>
                    <th className="py-3 px-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/15">
                  {payouts.map((p) => (
                    <tr key={p.id} className="hover:bg-surface-container/40">
                      <td className="py-3.5 px-4 font-mono font-bold text-xs text-on-surface">
                        {p.payout_number}
                      </td>
                      <td className="py-3.5 px-4 text-xs capitalize">
                        {p.method.replace(/_/g, " ")}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-on-surface">
                        {formatCurrency(p.amount, p.currency_code)}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant={
                            p.status === "completed"
                              ? "success"
                              : p.status === "processing"
                                ? "primary"
                                : p.status === "pending"
                                  ? "warning"
                                  : "error"
                          }
                          size="sm"
                        >
                          {p.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-on-surface-variant">
                        {p.gateway_payout_ref ? (
                          <span className="font-mono text-on-surface block">
                            Ref: {p.gateway_payout_ref}
                          </span>
                        ) : null}
                        {p.admin_notes || "—"}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-on-surface-variant">
                        {new Date(p.requested_at || p.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Request Payout Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => !requestMutation.isPending && setIsModalOpen(false)}
        title="Request Seller Payout"
        description="Submit your available net earnings balance for administrator settlement."
        size="md"
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-4 flex items-center justify-between">
            <span className="text-xs font-semibold text-on-surface">
              Withdrawal Amount (All Available Earnings)
            </span>
            <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(summary?.availableBalance ?? 0, currency)}
            </span>
          </div>

          {!hasSavedDestination ? (
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs space-y-2">
              <p className="font-semibold text-on-surface">
                Payout Account Not Configured Yet
              </p>
              <p className="text-on-surface-variant">
                Please set up your Bank Transfer / PayPal / Wise / Stripe account details before requesting a payout.
              </p>
              <Link to="/dashboard/seller/settings/payouts">
                <Button variant="primary" size="sm" className="cursor-pointer">
                  Configure Payout Account →
                </Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="rounded-xl bg-surface-container border border-outline-variant/25 p-3.5 text-xs space-y-1">
                <span className="text-on-surface-variant">Destination Method:</span>{" "}
                <strong className="capitalize text-on-surface">
                  {profileData?.profile.preferred_method.replace(/_/g, " ")}
                </strong>
                <div>
                  <span className="text-on-surface-variant">Account Holder:</span>{" "}
                  <strong className="text-on-surface">
                    {profileData?.profile.account_holder_name}
                  </strong>
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="seller-payout-notes">Note for Administrator (Optional)</Label>
                <Input
                  id="seller-payout-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional payout note"
                  disabled={requestMutation.isPending}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsModalOpen(false)}
                  disabled={requestMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  isLoading={requestMutation.isPending}
                  onClick={() => requestMutation.mutate()}
                  className="cursor-pointer"
                >
                  Confirm Payout Request
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default SellerPayoutsPage;
