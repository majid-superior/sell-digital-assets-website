import React, { useEffect, useState } from "react";
import { useSearchParams, useLocation, Link } from "react-router-dom";
import { toast } from "sonner";
import { Icons } from "@/lib/icons/index.ts";
import { Badge, Button, Card, CardContent, Spinner } from "@/components/ui/index.ts";
import { paymentService, type VerifyPaymentResponse } from "@/services/v1/paymentService.ts";
import { downloadService } from "@/services/v1/downloadService.ts";
import { formatCurrency } from "@/utils/currency.ts";

export const CheckoutReturnPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const isCancelRoute = location.pathname.includes("/cancel");

  const orderId = searchParams.get("orderId") || "";
  const provider = searchParams.get("provider") || undefined;
  const sessionId = searchParams.get("session_id") || undefined;
  const paypalToken = searchParams.get("token") || undefined;

  const [status, setStatus] = useState<"loading" | "success" | "pending" | "cancelled" | "error">(
    isCancelRoute ? "cancelled" : "loading",
  );
  const [result, setResult] = useState<VerifyPaymentResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [downloadingAssetId, setDownloadingAssetId] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) {
      setStatus(isCancelRoute ? "cancelled" : "error");
      setErrorMessage("Order reference is missing from the checkout redirect URL.");
      return;
    }

    if (isCancelRoute) {
      paymentService.cancelOrder(orderId).catch(() => {});
      setStatus("cancelled");
      return;
    }

    let cancelled = false;
    setStatus("loading");

    paymentService
      .verifyPayment({
        orderId,
        provider,
        sessionId: sessionId || paypalToken,
        paypalOrderId: provider === "paypal" ? paypalToken || sessionId : undefined,
      })
      .then((res) => {
        if (cancelled) return;
        setResult(res);
        if (res.verified) {
          setStatus("success");
        } else if (res.status === "cancelled" || res.status === "failed") {
          setStatus("error");
          setErrorMessage(res.message || "Payment was not completed.");
        } else {
          setStatus("pending");
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus("error");
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "We could not verify your payment right now. Check your Orders page shortly.",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [orderId, provider, sessionId, paypalToken, isCancelRoute]);

  const handleDownload = async (assetId: string, licenseKey?: string | null) => {
    setDownloadingAssetId(assetId);
    try {
      const dl = await downloadService.generateDownloadLink(assetId, {
        licenseKey: licenseKey || undefined,
      });
      downloadService.downloadFile(dl.downloadUrl, dl.fileName);
      toast.success("Download Started", {
        description: `Downloading ${dl.fileName}.`,
      });
    } catch (err) {
      toast.error("Download Failed", {
        description: err instanceof Error ? err.message : "Unable to generate download link.",
      });
    } finally {
      setDownloadingAssetId(null);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <Card className="border-outline-variant/30 shadow-xl overflow-hidden">
        <CardContent className="p-8 space-y-6">
          {status === "loading" && (
            <div className="flex flex-col items-center text-center py-8 space-y-4">
              <Spinner size="lg" />
              <h1 className="text-2xl font-extrabold text-on-surface">
                Confirming Your Payment...
              </h1>
              <p className="text-sm text-on-surface-variant max-w-md">
                We are verifying your transaction with the payment gateway and generating your cryptographic license key(s).
              </p>
            </div>
          )}

          {status === "success" && result?.order && (
            <div className="space-y-6">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Icons.Success size={34} />
                </div>
                <Badge variant="success" size="sm">
                  Payment Confirmed
                </Badge>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface">
                  Thank You for Your Purchase!
                </h1>
                <p className="text-sm text-on-surface-variant">
                  Order <strong className="font-mono text-on-surface">{result.order.order_number}</strong> •{" "}
                  Total Paid{" "}
                  <strong className="text-on-surface">
                    {formatCurrency(result.order.total_amount, result.order.currency_code)}
                  </strong>
                </p>
              </div>

              <div className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Your Purchased Assets & License Keys
                </h2>
                {result.order.items.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-outline-variant/30 bg-surface-container p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="font-bold text-sm text-on-surface truncate">
                        {item.asset_title}
                      </div>
                      <div className="text-xs text-on-surface-variant capitalize">
                        {item.license_tier_type} License
                      </div>
                      {item.license_key && (
                        <div className="flex items-center gap-2 pt-1">
                          <code className="text-xs font-mono bg-surface-container-highest px-2 py-0.5 rounded text-primary">
                            {item.license_key}
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard.writeText(item.license_key!);
                              toast.success("License key copied!");
                            }}
                            className="text-xs text-on-surface-variant hover:text-primary cursor-pointer"
                            title="Copy license key"
                          >
                            <Icons.Copy size={13} />
                          </button>
                        </div>
                      )}
                    </div>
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
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link to="/dashboard/buyer/orders">
                  <Button variant="primary" size="md" className="cursor-pointer">
                    View My Orders
                  </Button>
                </Link>
                <Link to="/dashboard/buyer/library/keys">
                  <Button variant="outline" size="md" className="cursor-pointer">
                    Manage License Keys
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {status === "pending" && (
            <div className="flex flex-col items-center text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-600 flex items-center justify-center">
                <Icons.AlertCircle size={32} />
              </div>
              <h1 className="text-2xl font-extrabold text-on-surface">
                Payment Verification Pending
              </h1>
              <p className="text-sm text-on-surface-variant max-w-md">
                {result?.message ||
                  "Your payment is still being finalized. Once confirmed, your license keys will appear automatically in your Buyer Dashboard."}
              </p>
              <Link to="/dashboard/buyer/orders">
                <Button variant="primary" size="md" className="cursor-pointer">
                  Go to My Orders
                </Button>
              </Link>
            </div>
          )}

          {status === "cancelled" && (
            <div className="flex flex-col items-center text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-surface-container-high text-on-surface-variant flex items-center justify-center">
                <Icons.Close size={32} />
              </div>
              <h1 className="text-2xl font-extrabold text-on-surface">Checkout Cancelled</h1>
              <p className="text-sm text-on-surface-variant max-w-md">
                No payment was charged. You can return to the marketplace anytime and choose Stripe, PayPal, or Bank Transfer.
              </p>
              <div className="flex items-center gap-3">
                <Link to="/explore">
                  <Button variant="primary" size="md" className="cursor-pointer">
                    Explore Marketplace
                  </Button>
                </Link>
                <Link to="/dashboard/buyer/orders">
                  <Button variant="outline" size="md" className="cursor-pointer">
                    My Orders
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {status === "error" && (
            <div className="flex flex-col items-center text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-error/15 text-error flex items-center justify-center">
                <Icons.AlertCircle size={32} />
              </div>
              <h1 className="text-2xl font-extrabold text-on-surface">
                Payment Verification Issue
              </h1>
              <p className="text-sm text-on-surface-variant max-w-md">{errorMessage}</p>
              <div className="flex items-center gap-3">
                <Link to="/dashboard/buyer/orders">
                  <Button variant="primary" size="md" className="cursor-pointer">
                    Check My Orders
                  </Button>
                </Link>
                <Link to="/explore">
                  <Button variant="outline" size="md" className="cursor-pointer">
                    Back to Marketplace
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CheckoutReturnPage;
