import React, { useState } from "react";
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
import { paymentService, type OrderRecord } from "@/services/v1/paymentService.ts";
import { downloadService } from "@/services/v1/downloadService.ts";
import { queryKeys } from "@/services/queryKeys.ts";
import { formatCurrency } from "@/utils/currency.ts";

type RefundReason =
  | "broken_file"
  | "misleading_preview"
  | "accidental_purchase"
  | "license_incompatibility"
  | "unauthorized_transaction"
  | "other";

export const BuyerOrdersPage: React.FC<{ mode?: "orders" | "invoices" }> = ({
  mode = "orders",
}) => {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);
  const [refundOrder, setRefundOrder] = useState<OrderRecord | null>(null);
  const [refundReason, setRefundReason] = useState<RefundReason>("accidental_purchase");
  const [refundDetails, setRefundDetails] = useState("");
  const [downloadingAssetId, setDownloadingAssetId] = useState<string | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: queryKeys.payments.buyerOrders({ page, status: statusFilter, search }),
    queryFn: () =>
      paymentService.getBuyerOrders({
        page,
        limit: 15,
        status: statusFilter,
        search,
      }),
  });

  const refundMutation = useMutation({
    mutationFn: () => {
      if (!refundOrder) throw new Error("No order selected");
      return paymentService.requestRefund({
        orderId: refundOrder.id,
        reason: refundReason,
        reasonDetails: refundDetails.trim(),
      });
    },
    onSuccess: (refund) => {
      toast.success("Refund Request Submitted", {
        description: `Request ${refund.refund_number} has been sent to platform administrators.`,
      });
      setRefundOrder(null);
      setRefundDetails("");
      void queryClient.invalidateQueries({ queryKey: queryKeys.payments.all });
    },
    onError: (err) => {
      toast.error("Refund Request Failed", {
        description: err instanceof Error ? err.message : "Could not submit refund request.",
      });
    },
  });

  const handleDownload = async (assetId: string, licenseKey?: string | null) => {
    setDownloadingAssetId(assetId);
    try {
      const dl = await downloadService.generateDownloadLink(assetId, {
        licenseKey: licenseKey || undefined,
      });
      downloadService.downloadFile(dl.downloadUrl, dl.fileName);
      toast.success("Download Started", { description: `Downloading ${dl.fileName}.` });
    } catch (err) {
      toast.error("Download Failed", {
        description: err instanceof Error ? err.message : "Unable to generate download link.",
      });
    } finally {
      setDownloadingAssetId(null);
    }
  };

  const orders = data?.items || [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-outline-variant/25 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            {mode === "invoices" ? "Invoices & Receipts" : "My Orders"}
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            {mode === "invoices"
              ? "View and print itemized receipts for your completed digital asset purchases."
              : "Track all orders, copy active license keys, download deliverables, or request refunds."}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          className="cursor-pointer shrink-0"
        >
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-64">
          <Input
            placeholder="Search order #..."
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
          <option value="all">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
          <option value="refunded">Refunded</option>
          <option value="cancelled">Cancelled</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {/* Orders List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16 gap-3 text-on-surface-variant">
          <Spinner size="md" /> Loading your orders...
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Icons.ShoppingBag size={28} />}
          title="No Orders Yet"
          description="Your purchased digital assets, invoices, and license keys will appear here after checkout."
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id} className="border-outline-variant/30 overflow-hidden">
              <CardHeader className="p-4 bg-surface-container/40 border-b border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <CardTitle className="font-mono text-sm font-bold text-on-surface">
                    {order.order_number}
                  </CardTitle>
                  <Badge
                    variant={
                      order.status === "completed" || order.status === "paid"
                        ? "success"
                        : order.status === "pending"
                          ? "warning"
                          : order.status === "refunded" || order.status === "partially_refunded"
                            ? "secondary"
                            : "error"
                    }
                    size="sm"
                  >
                    {order.status.replace(/_/g, " ")}
                  </Badge>
                  <Badge variant="outline" size="sm" className="uppercase">
                    {order.payment_provider}
                  </Badge>
                  <span className="text-xs text-on-surface-variant">
                    {new Date(order.created_at).toLocaleDateString()}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-extrabold text-on-surface mr-1">
                    {formatCurrency(order.total_amount, order.currency_code)}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setInvoiceOrder(order)}
                    leftIcon={<Icons.Receipt size={13} />}
                    className="cursor-pointer"
                  >
                    Invoice
                  </Button>
                  {order.status === "pending" && order.checkout_url && (
                    <a href={order.checkout_url}>
                      <Button variant="primary" size="sm" className="cursor-pointer">
                        Complete Payment
                      </Button>
                    </a>
                  )}
                  {(order.status === "completed" || order.status === "paid") &&
                    order.total_amount > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setRefundOrder(order)}
                        leftIcon={<Icons.RotateCcw size={13} />}
                        className="cursor-pointer"
                      >
                        Request Refund
                      </Button>
                    )}
                </div>
              </CardHeader>

              <CardContent className="p-4 divide-y divide-outline-variant/15">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="font-bold text-sm text-on-surface truncate">
                        {item.asset_title}
                      </div>
                      <div className="text-xs text-on-surface-variant capitalize">
                        {item.license_tier_type} License •{" "}
                        {formatCurrency(item.net_amount, order.currency_code)}
                      </div>
                      {item.license_key && (
                        <div className="flex items-center gap-2 pt-0.5">
                          <code className="text-[11px] font-mono bg-surface-container-high px-2 py-0.5 rounded text-primary">
                            {item.license_key}
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard.writeText(item.license_key!);
                              toast.success("License key copied!");
                            }}
                            className="text-on-surface-variant hover:text-primary cursor-pointer"
                            title="Copy license key"
                          >
                            <Icons.Copy size={13} />
                          </button>
                          {item.license_status === "revoked" && (
                            <Badge variant="error" size="sm">
                              Revoked
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>

                    {(order.status === "completed" || order.status === "paid") &&
                      item.license_status !== "revoked" && (
                        <Button
                          variant="primary"
                          size="sm"
                          isLoading={downloadingAssetId === item.asset_id}
                          onClick={() => void handleDownload(item.asset_id, item.license_key)}
                          leftIcon={<Icons.Download size={14} />}
                          className="shrink-0 cursor-pointer"
                        >
                          Download
                        </Button>
                      )}
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs">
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
        </div>
      )}

      {/* Printable Invoice Modal */}
      <Modal
        isOpen={Boolean(invoiceOrder)}
        onClose={() => setInvoiceOrder(null)}
        title={invoiceOrder ? `Invoice — ${invoiceOrder.order_number}` : "Invoice"}
        description="Official transaction receipt for your records."
        size="md"
      >
        {invoiceOrder && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-surface-container border border-outline-variant/20">
              <div>
                <span className="text-on-surface-variant block">Order Date</span>
                <strong className="text-on-surface">
                  {new Date(invoiceOrder.created_at).toLocaleString()}
                </strong>
              </div>
              <div>
                <span className="text-on-surface-variant block">Payment Method</span>
                <strong className="uppercase text-on-surface">
                  {invoiceOrder.payment_provider}
                </strong>
              </div>
              <div>
                <span className="text-on-surface-variant block">Status</span>
                <strong className="capitalize text-on-surface">{invoiceOrder.status}</strong>
              </div>
              <div>
                <span className="text-on-surface-variant block">Gateway Ref</span>
                <strong className="font-mono text-on-surface break-all">
                  {invoiceOrder.payment_gateway_ref || "—"}
                </strong>
              </div>
            </div>

            <div className="border border-outline-variant/20 rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-surface-container/60 border-b border-outline-variant/20 text-on-surface-variant">
                    <th className="py-2 px-3">Item</th>
                    <th className="py-2 px-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/15">
                  {invoiceOrder.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2 px-3">
                        <div className="font-semibold text-on-surface">{item.asset_title}</div>
                        <div className="text-[11px] text-on-surface-variant capitalize">
                          {item.license_tier_type} License
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right font-semibold text-on-surface">
                        {formatCurrency(item.price, invoiceOrder.currency_code)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5 pt-1 text-right">
              <div className="text-on-surface-variant">
                Subtotal: {formatCurrency(invoiceOrder.subtotal_amount, invoiceOrder.currency_code)}
              </div>
              {invoiceOrder.discount_amount > 0 && (
                <div className="text-emerald-600 dark:text-emerald-400">
                  Discount: −{formatCurrency(invoiceOrder.discount_amount, invoiceOrder.currency_code)}
                </div>
              )}
              <div className="text-base font-extrabold text-on-surface pt-1 border-t border-outline-variant/20">
                Total Paid: {formatCurrency(invoiceOrder.total_amount, invoiceOrder.currency_code)}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="cursor-pointer"
              >
                Print Receipt
              </Button>
              <Button variant="primary" size="sm" onClick={() => setInvoiceOrder(null)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Request Refund Modal */}
      <Modal
        isOpen={Boolean(refundOrder)}
        onClose={() => !refundMutation.isPending && setRefundOrder(null)}
        title={refundOrder ? `Request Refund — ${refundOrder.order_number}` : "Request Refund"}
        description="Submit a refund request for administrator review. Approved refunds automatically revoke associated license keys."
        size="md"
      >
        {refundOrder && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (refundDetails.trim().length < 5) {
                toast.error("Details Required", {
                  description: "Please describe the issue in at least 5 characters.",
                });
                return;
              }
              refundMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="rounded-xl bg-surface-container p-3.5 text-xs flex justify-between items-center">
              <span className="text-on-surface-variant">Refundable Order Total</span>
              <strong className="text-base text-on-surface">
                {formatCurrency(refundOrder.total_amount, refundOrder.currency_code)}
              </strong>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="buyer-refund-reason">Reason *</Label>
              <select
                id="buyer-refund-reason"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value as RefundReason)}
                className="w-full rounded-xl border border-outline-variant/40 bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface cursor-pointer"
              >
                <option value="accidental_purchase">Accidental Purchase</option>
                <option value="broken_file">Broken or Corrupted File</option>
                <option value="misleading_preview">Misleading Preview</option>
                <option value="license_incompatibility">License Incompatibility</option>
                <option value="unauthorized_transaction">Unauthorized Transaction</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="buyer-refund-details">Details *</Label>
              <Input
                id="buyer-refund-details"
                value={refundDetails}
                onChange={(e) => setRefundDetails(e.target.value)}
                placeholder="Explain why you are requesting a refund"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRefundOrder(null)}
                disabled={refundMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={refundMutation.isPending}
                className="cursor-pointer"
              >
                Submit Refund Request
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default BuyerOrdersPage;
