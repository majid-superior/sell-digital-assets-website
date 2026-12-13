import React, { useState, useEffect } from "react";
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
  Input,
  Label,
  Spinner,
} from "@/components/ui/index.ts";
import { paymentService } from "@/services/v1/paymentService.ts";
import { queryKeys } from "@/services/queryKeys.ts";
import { formatCurrency } from "@/utils/currency.ts";

type PayoutMethod = "bank_transfer" | "paypal" | "wise" | "stripe_connect" | "manual";

export const SellerPayoutSettingsPage: React.FC = () => {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.payments.sellerPayoutProfile(),
    queryFn: () => paymentService.getSellerPayoutProfile(),
  });

  const [preferredMethod, setPreferredMethod] = useState<PayoutMethod>("bank_transfer");
  const [accountHolderName, setAccountHolderName] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [iban, setIban] = useState("");
  const [paypalEmail, setPaypalEmail] = useState("");
  const [wiseEmail, setWiseEmail] = useState("");
  const [stripeAccountId, setStripeAccountId] = useState("");

  useEffect(() => {
    if (!data?.profile) return;
    setPreferredMethod(data.profile.preferred_method || "bank_transfer");
    setAccountHolderName(data.profile.account_holder_name || "");
    const d = data.profile.destination_details || {};
    setBankName(String(d.bankName || ""));
    setAccountNumber(String(d.accountNumber || ""));
    setIban(String(d.iban || ""));
    setPaypalEmail(String(d.paypalEmail || ""));
    setWiseEmail(String(d.wiseEmail || ""));
    setStripeAccountId(String(d.stripeAccountId || ""));
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const destinationDetails: Record<string, unknown> =
        preferredMethod === "bank_transfer"
          ? {
              bankName: bankName.trim(),
              accountNumber: accountNumber.trim(),
              iban: iban.trim(),
            }
          : preferredMethod === "paypal"
            ? { paypalEmail: paypalEmail.trim() }
            : preferredMethod === "wise"
              ? { wiseEmail: wiseEmail.trim() }
              : preferredMethod === "stripe_connect"
                ? { stripeAccountId: stripeAccountId.trim() }
                : { note: accountNumber.trim() };

      return paymentService.updateSellerPayoutProfile({
        preferredMethod,
        accountHolderName: accountHolderName.trim(),
        destinationDetails,
      });
    },
    onSuccess: () => {
      toast.success("Payout Profile Saved", {
        description: "Your payout destination details have been updated.",
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.payments.sellerPayoutProfile(),
      });
    },
    onError: (err) => {
      toast.error("Save Failed", {
        description: err instanceof Error ? err.message : "Could not save payout settings.",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (accountHolderName.trim().length < 2) {
      toast.error("Account Holder Name Required", {
        description: "Please enter the legal name on your payout account.",
      });
      return;
    }
    saveMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 gap-3 text-on-surface-variant">
        <Spinner size="md" /> Loading payout settings...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="border-b border-outline-variant/25 pb-5">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
          Payout Account & Commission Rate
        </h1>
        <p className="text-sm text-on-surface-variant mt-1">
          Configure where administrators should disburse your net seller earnings.
        </p>
      </div>

      {/* Commission Transparency Card */}
      {data && (
        <Card className="border-primary/25 bg-primary/5">
          <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-on-surface">
                  Your Active Platform Commission Rate
                </span>
                <Badge
                  variant={data.commission.isCustomCommissionRate ? "secondary" : "primary"}
                  size="sm"
                >
                  {data.commission.appliedCommissionRate}% Cutoff
                </Badge>
              </div>
              <p className="text-xs text-on-surface-variant">
                {data.commission.isCustomCommissionRate
                  ? `An administrator assigned you a custom commission rate of ${data.commission.appliedCommissionRate}% (platform default is ${data.commission.globalPlatformFeePercent}%).`
                  : `Standard platform commission rate applies (${data.commission.globalPlatformFeePercent}% deducted per sale).`}{" "}
                Minimum withdrawal threshold:{" "}
                <strong>{formatCurrency(data.payoutMinimum, data.currency.code)}</strong>.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payout Account Form */}
      <Card className="border-outline-variant/30">
        <CardHeader className="p-5 border-b border-outline-variant/20">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Icons.CreditCard size={18} className="text-primary" /> Destination Account Details
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="payout-method">Preferred Payout Method *</Label>
                <select
                  id="payout-method"
                  value={preferredMethod}
                  onChange={(e) => setPreferredMethod(e.target.value as PayoutMethod)}
                  className="w-full rounded-xl border border-outline-variant/40 bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface cursor-pointer"
                >
                  <option value="bank_transfer">Bank Transfer / IBAN</option>
                  <option value="paypal">PayPal</option>
                  <option value="wise">Wise</option>
                  <option value="stripe_connect">Stripe Connect</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="payout-holder">Account Holder Name *</Label>
                <Input
                  id="payout-holder"
                  value={accountHolderName}
                  onChange={(e) => setAccountHolderName(e.target.value)}
                  placeholder="Full legal or business name"
                  required
                />
              </div>
            </div>

            {preferredMethod === "bank_transfer" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1.5">
                  <Label htmlFor="payout-bank">Bank Name</Label>
                  <Input
                    id="payout-bank"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g., HBL / Meezan / Chase"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="payout-acct-num">Account Number</Label>
                  <Input
                    id="payout-acct-num"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="Account #"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="payout-iban">IBAN / Routing / SWIFT</Label>
                  <Input
                    id="payout-iban"
                    value={iban}
                    onChange={(e) => setIban(e.target.value)}
                    placeholder="IBAN or routing details"
                    className="font-mono"
                  />
                </div>
              </div>
            )}

            {preferredMethod === "paypal" && (
              <div className="space-y-1.5">
                <Label htmlFor="payout-paypal">PayPal Account Email *</Label>
                <Input
                  id="payout-paypal"
                  type="email"
                  value={paypalEmail}
                  onChange={(e) => setPaypalEmail(e.target.value)}
                  placeholder="payouts@yourstudio.com"
                  required
                />
              </div>
            )}

            {preferredMethod === "wise" && (
              <div className="space-y-1.5">
                <Label htmlFor="payout-wise">Wise Account Email *</Label>
                <Input
                  id="payout-wise"
                  type="email"
                  value={wiseEmail}
                  onChange={(e) => setWiseEmail(e.target.value)}
                  placeholder="wise@yourstudio.com"
                  required
                />
              </div>
            )}

            {preferredMethod === "stripe_connect" && (
              <div className="space-y-1.5">
                <Label htmlFor="payout-stripe">Stripe Connected Account ID *</Label>
                <Input
                  id="payout-stripe"
                  value={stripeAccountId}
                  onChange={(e) => setStripeAccountId(e.target.value)}
                  placeholder="acct_..."
                  className="font-mono"
                  required
                />
              </div>
            )}

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={saveMutation.isPending}
                className="cursor-pointer"
              >
                Save Payout Profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default SellerPayoutSettingsPage;
