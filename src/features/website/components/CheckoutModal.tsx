import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Icons } from "@/lib/icons/index.ts";
import { Badge, Button, Input, Label, Modal, Spinner } from "@/components/ui/index.ts";
import { paymentService, type PublicPaymentProvider } from "@/services/v1/paymentService.ts";
import { couponService } from "@/services/v1/couponService.ts";
import { queryKeys } from "@/services/queryKeys.ts";
import { formatCurrency } from "@/utils/currency.ts";
import type { TierType } from "@/types/asset.ts";

export interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  assetId: string;
  assetTitle: string;
  tierType: TierType;
  unitPrice: number;
  currency?: string;
  onFreeOrderCompleted?: (licenseKey: string) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  assetId,
  assetTitle,
  tierType,
  unitPrice,
  currency,
  onFreeOrderCompleted,
}) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: providers = [], isLoading: isLoadingProviders } = useQuery<
    PublicPaymentProvider[]
  >({
    queryKey: queryKeys.payments.providers(),
    queryFn: () => paymentService.getProviders(),
    enabled: isOpen,
    staleTime: 60_000,
  });

  const [selectedProvider, setSelectedProvider] = useState<string>("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountPercent: number;
    discountAmount: number;
    finalTotal: number;
  } | null>(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);

  const [manualPaymentRef, setManualPaymentRef] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Pick first ready provider automatically when providers load
  useEffect(() => {
    if (!isOpen || providers.length === 0) return;
    if (selectedProvider && providers.some((p) => p.code === selectedProvider)) return;
    const best =
      providers.find((p) => p.isConfigured && p.currencySupported) || providers[0];
    if (best) setSelectedProvider(best.code);
  }, [isOpen, providers, selectedProvider]);

  const effectiveTotal = appliedCoupon ? appliedCoupon.finalTotal : unitPrice;
  const isFreeOrder = effectiveTotal <= 0;
  const activeProviderObj = providers.find((p) => p.code === selectedProvider);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setIsValidatingCoupon(true);
    try {
      const result = await couponService.validateCoupon({
        code,
        items: [{ assetId, tierType, price: unitPrice }],
      });
      setAppliedCoupon({
        code: result.coupon.code,
        discountPercent: result.coupon.discountPercent,
        discountAmount: result.discountAmount,
        finalTotal: result.finalTotal,
      });
      toast.success("Coupon Applied!", {
        description: `Saved ${formatCurrency(result.discountAmount, currency)} (${result.coupon.discountPercent}% off).`,
      });
    } catch (err) {
      setAppliedCoupon(null);
      toast.error("Invalid Coupon", {
        description: err instanceof Error ? err.message : "Coupon could not be applied.",
      });
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleCompleteCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFreeOrder && !selectedProvider) {
      toast.error("Select Payment Method", {
        description: "Please choose a payment provider to continue.",
      });
      return;
    }

    if (!isFreeOrder && selectedProvider === "manual_bank" && !manualPaymentRef.trim()) {
      toast.error("Transfer Reference Required", {
        description: "Please enter your bank transaction or receipt reference number.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const origin = window.location.origin;
      const result = await paymentService.createCheckout({
        items: [{ assetId, tierType }],
        provider: isFreeOrder ? "free" : selectedProvider,
        couponCode: appliedCoupon?.code || undefined,
        manualPaymentRef:
          selectedProvider === "manual_bank" ? manualPaymentRef.trim() : undefined,
        customerNotes: customerNotes.trim() || undefined,
        successUrl: `${origin}/checkout/success`,
        cancelUrl: `${origin}/checkout/cancel`,
      });

      void queryClient.invalidateQueries({ queryKey: queryKeys.payments.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.licenses.buyer() });

      // 1. Free immediate completion
      if (result.status === "completed") {
        const key = result.issuedLicenses?.[0]?.licenseKey || "";
        toast.success("Order Completed!", {
          description: key
            ? `License key ${key} has been issued to your library.`
            : "Your digital asset is ready in your library.",
        });
        onClose();
        if (key && onFreeOrderCompleted) {
          onFreeOrderCompleted(key);
        } else {
          void navigate("/dashboard/buyer/orders");
        }
        return;
      }

      // 2. Third-party gateway redirect (Stripe Checkout or PayPal Approve)
      if (result.requiresRedirect && result.checkoutUrl) {
        toast.success(`Redirecting to ${result.providerName || "Payment Gateway"}...`);
        window.location.assign(result.checkoutUrl);
        return;
      }

      // 3. Manual Bank Transfer submitted for admin verification
      toast.success("Bank Transfer Order Submitted", {
        description: `Order ${result.order.order_number} is pending verification. Your license will activate once confirmed by an administrator.`,
      });
      onClose();
      void navigate("/dashboard/buyer/orders");
    } catch (err) {
      toast.error("Checkout Failed", {
        description:
          err instanceof Error
            ? err.message
            : "Unable to initiate payment. Please try another method or try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isSubmitting && onClose()}
      title="Secure Checkout"
      description="Complete your purchase using your preferred payment method. Licenses issue automatically upon confirmation."
      size="md"
    >
      <form onSubmit={handleCompleteCheckout} className="space-y-5">
        {/* Order Summary Box */}
        <div className="rounded-2xl bg-surface-container border border-outline-variant/25 p-4 space-y-2.5 text-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-bold text-on-surface truncate">{assetTitle}</div>
              <div className="text-xs text-on-surface-variant capitalize">
                {tierType} License • Instant Digital Delivery
              </div>
            </div>
            <div className="font-bold text-on-surface shrink-0">
              {formatCurrency(unitPrice, currency)}
            </div>
          </div>

          {appliedCoupon && (
            <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 pt-1 border-t border-outline-variant/20">
              <span className="flex items-center gap-1.5">
                <Icons.Tag size={13} /> Coupon {appliedCoupon.code} ({appliedCoupon.discountPercent}% off)
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput("");
                  }}
                  className="text-on-surface-variant hover:text-error underline ml-1 cursor-pointer"
                >
                  Remove
                </button>
              </span>
              <span className="font-bold">
                −{formatCurrency(appliedCoupon.discountAmount, currency)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-outline-variant/25">
            <span className="font-bold text-on-surface">Total Payable</span>
            <span className="text-xl font-extrabold text-primary">
              {isFreeOrder ? "FREE" : formatCurrency(effectiveTotal, currency)}
            </span>
          </div>
        </div>

        {/* Coupon Input */}
        {unitPrice > 0 && !appliedCoupon && (
          <div className="space-y-1.5">
            <Label htmlFor="checkout-coupon">Have a Promo / Coupon Code?</Label>
            <div className="flex items-center gap-2">
              <Input
                id="checkout-coupon"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Enter seller coupon code"
                className="font-mono uppercase"
                disabled={isValidatingCoupon || isSubmitting}
              />
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => void handleApplyCoupon()}
                isLoading={isValidatingCoupon}
                disabled={!couponInput.trim() || isSubmitting}
                className="shrink-0 cursor-pointer"
              >
                Apply
              </Button>
            </div>
          </div>
        )}

        {/* Multi-Gateway Payment Method Selector */}
        {!isFreeOrder && (
          <div className="space-y-2.5">
            <Label>Select Payment Method *</Label>
            {isLoadingProviders ? (
              <div className="flex items-center gap-2 py-4 text-xs text-on-surface-variant">
                <Spinner size="sm" /> Loading available payment gateways...
              </div>
            ) : providers.length === 0 ? (
              <div className="rounded-xl border border-error/30 bg-error/5 p-3 text-xs text-error">
                No payment gateways are currently enabled. Please contact platform support.
              </div>
            ) : (
              <div className="space-y-2">
                {providers.map((provider) => {
                  const isSelected = selectedProvider === provider.code;
                  const canUse = provider.isConfigured && provider.currencySupported;

                  return (
                    <button
                      key={provider.code}
                      type="button"
                      onClick={() => setSelectedProvider(provider.code)}
                      className={`w-full p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                        isSelected
                          ? "border-primary bg-primary/10 ring-1 ring-primary"
                          : "border-outline-variant/30 hover:bg-surface-container"
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Icons.CreditCard size={15} className="text-primary shrink-0" />
                          <span className="font-bold text-sm text-on-surface">
                            {provider.name}
                          </span>
                          {provider.mode === "sandbox" && (
                            <Badge variant="warning" size="sm">
                              Test Mode
                            </Badge>
                          )}
                          {!provider.isConfigured && (
                            <Badge variant="outline" size="sm">
                              Awaiting Keys
                            </Badge>
                          )}
                          {!provider.currencySupported && (
                            <Badge variant="error" size="sm">
                              Currency Not Supported
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-on-surface-variant leading-relaxed">
                          {provider.description}
                        </p>
                      </div>
                      <span
                        className={`mt-1 h-4 w-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                          isSelected
                            ? "border-primary bg-primary"
                            : "border-outline-variant"
                        }`}
                      >
                        {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                      {!canUse && <span className="sr-only">Unavailable</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Manual Bank Transfer Details & Reference Input */}
        {!isFreeOrder && activeProviderObj?.code === "manual_bank" && (
          <div className="rounded-xl bg-surface-container/70 border border-outline-variant/30 p-4 space-y-3 text-xs">
            <div className="font-bold text-on-surface flex items-center gap-1.5">
              <Icons.Info size={14} className="text-primary" /> Platform Merchant Bank Account
            </div>
            <div className="grid grid-cols-2 gap-2">
              {Boolean(activeProviderObj.publicConfig?.bankName) && (
                <div>
                  <span className="text-on-surface-variant block">Bank Name</span>
                  <strong className="text-on-surface">
                    {String(activeProviderObj.publicConfig.bankName)}
                  </strong>
                </div>
              )}
              {Boolean(activeProviderObj.publicConfig?.accountTitle) && (
                <div>
                  <span className="text-on-surface-variant block">Account Title</span>
                  <strong className="text-on-surface">
                    {String(activeProviderObj.publicConfig.accountTitle)}
                  </strong>
                </div>
              )}
              {Boolean(activeProviderObj.publicConfig?.accountNumber) && (
                <div>
                  <span className="text-on-surface-variant block">Account #</span>
                  <strong className="font-mono text-on-surface">
                    {String(activeProviderObj.publicConfig.accountNumber)}
                  </strong>
                </div>
              )}
              {Boolean(activeProviderObj.publicConfig?.iban) && (
                <div className="col-span-2">
                  <span className="text-on-surface-variant block">IBAN / Routing</span>
                  <strong className="font-mono text-on-surface break-all">
                    {String(activeProviderObj.publicConfig.iban)}
                  </strong>
                </div>
              )}
            </div>
            {Boolean(activeProviderObj.publicConfig?.instructions) && (
              <p className="text-on-surface-variant leading-relaxed">
                {String(activeProviderObj.publicConfig.instructions)}
              </p>
            )}
            <div className="space-y-1 pt-1">
              <Label htmlFor="manual-bank-ref">Your Bank Transaction / Receipt Reference *</Label>
              <Input
                id="manual-bank-ref"
                value={manualPaymentRef}
                onChange={(e) => setManualPaymentRef(e.target.value)}
                placeholder="e.g., FT261211983412"
                required
                disabled={isSubmitting}
              />
            </div>
          </div>
        )}

        {/* Optional Order Notes */}
        <div className="space-y-1">
          <Label htmlFor="checkout-notes">Order Note (Optional)</Label>
          <Input
            id="checkout-notes"
            value={customerNotes}
            onChange={(e) => setCustomerNotes(e.target.value)}
            placeholder="Invoice company name or billing reference"
            disabled={isSubmitting}
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-outline-variant/20">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={onClose}
            disabled={isSubmitting}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
            disabled={!isFreeOrder && providers.length === 0}
            leftIcon={<Icons.Lock size={15} />}
            className="cursor-pointer"
          >
            {isFreeOrder
              ? "Claim Free License"
              : selectedProvider === "manual_bank"
                ? `Submit Order (${formatCurrency(effectiveTotal, currency)})`
                : `Pay ${formatCurrency(effectiveTotal, currency)}`}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default CheckoutModal;
