// src/services/v1/paymentService.ts
import { apiClient } from "../api.ts";

export interface PublicPaymentProvider {
  code: string;
  name: string;
  description: string;
  mode: "sandbox" | "live";
  displayOrder: number;
  supportedCurrencies: string[];
  currencySupported: boolean;
  isConfigured: boolean;
  publishableKey: string | null;
  publicConfig: Record<string, unknown>;
}

export interface OrderItemRecord {
  id: string;
  order_id: string;
  asset_id: string;
  seller_id: string;
  license_tier_type: string;
  license_id?: string | null;
  license_key?: string | null;
  license_status?: string | null;
  asset_title: string;
  asset_slug?: string | null;
  asset_preview_url?: string | null;
  seller_name?: string | null;
  seller_email?: string | null;
  price: number;
  discount_amount: number;
  net_amount: number;
  platform_fee_rate: number;
  platform_fee_amount: number;
  seller_earning_amount: number;
  payout_status: string;
  order_number?: string | null;
  order_status?: string | null;
  payment_provider?: string | null;
  currency_code?: string | null;
  paid_at?: string | null;
  buyer_name?: string | null;
  buyer_email?: string | null;
  created_at: string;
}

export interface PaymentTransactionRecord {
  id: string;
  order_id: string;
  order_number?: string;
  order_status?: string;
  provider_code: string;
  transaction_type: string;
  external_session_id?: string | null;
  external_payment_id?: string | null;
  amount: number;
  currency_code: string;
  status: string;
  failure_reason?: string | null;
  created_at: string;
}

export interface OrderRecord {
  id: string;
  order_number: string;
  buyer_id: string;
  buyer_name?: string | null;
  buyer_email?: string | null;
  currency_code: string;
  subtotal_amount: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  platform_fee_total: number;
  seller_earning_total: number;
  status: string;
  payment_provider: string;
  payment_gateway_ref?: string | null;
  checkout_url?: string | null;
  customer_notes?: string | null;
  paid_at?: string | null;
  created_at: string;
  items_count?: number;
  items: OrderItemRecord[];
  transactions?: PaymentTransactionRecord[];
}

export interface CreateCheckoutResponse {
  order: OrderRecord;
  provider: string;
  providerName?: string;
  requiresRedirect: boolean;
  checkoutUrl: string | null;
  sessionId: string | null;
  status: string;
  issuedLicenses?: Array<{
    orderItemId: string;
    assetId: string;
    assetTitle: string;
    tier: string;
    licenseKey: string;
  }>;
  gatewayMetadata?: Record<string, unknown>;
  breakdown: {
    subtotal: number;
    discount: number;
    total: number;
    platformFeeTotal: number;
    sellerEarningTotal: number;
    currency: string;
  };
}

export interface VerifyPaymentResponse {
  verified: boolean;
  alreadyCompleted?: boolean;
  status?: string;
  message?: string;
  order: OrderRecord;
  issuedLicenses?: Array<{
    orderItemId: string;
    assetId: string;
    assetTitle: string;
    tier: string;
    licenseKey: string;
  }>;
}

export interface SellerFinanceSummary {
  currency: { code: string; symbol: string; name: string };
  appliedCommissionRate: number;
  isCustomCommissionRate: boolean;
  globalPlatformFeePercent: number;
  payoutMinimum: number;
  totalGrossSales: number;
  totalDiscounts: number;
  totalPaymentReceived: number;
  totalPlatformDeduction: number;
  effectiveDeductionPercent: number;
  totalNetEarnings: number;
  availableBalance: number;
  pendingBalance: number;
  processingPayouts: number;
  totalPaidOut: number;
  totalRefunded: number;
  canRequestPayout: boolean;
  totalSalesCount: number;
  recentSales: OrderItemRecord[];
}

export interface SellerPayoutProfileResponse {
  profile: {
    id?: string;
    seller_id: string;
    preferred_method: "stripe_connect" | "paypal" | "wise" | "bank_transfer" | "manual";
    account_holder_name: string;
    destination_details: Record<string, unknown>;
    is_verified: boolean;
  };
  commission: {
    appliedCommissionRate: number;
    isCustomCommissionRate: boolean;
    globalPlatformFeePercent: number;
  };
  payoutMinimum: number;
  currency: { code: string; symbol: string; name: string };
}

export interface SellerPayoutRecord {
  id: string;
  payout_number: string;
  seller_id: string;
  amount: number;
  currency_code: string;
  method: string;
  status: string;
  destination_details: Record<string, unknown>;
  gateway_payout_ref?: string | null;
  admin_notes?: string | null;
  items_count?: number;
  requested_at: string;
  processed_at?: string | null;
  created_at: string;
}

export interface RefundRecord {
  id: string;
  refund_number: string;
  order_id: string;
  order_number?: string;
  order_item_id?: string | null;
  asset_title?: string | null;
  amount: number;
  currency_code: string;
  reason: string;
  reason_details?: string | null;
  status: string;
  gateway_refund_id?: string | null;
  admin_notes?: string | null;
  resolved_at?: string | null;
  created_at: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface Envelope<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: PaginationMeta;
  summary?: unknown;
}

export const paymentService = {
  getProviders: async (): Promise<PublicPaymentProvider[]> => {
    const res = await apiClient.get<Envelope<PublicPaymentProvider[]>>(
      "/api/v1/payments/providers",
    );
    return res.data || [];
  },

  createCheckout: async (payload: {
    items: Array<{ assetId: string; tierType: "personal" | "commercial" | "extended" }>;
    provider: string;
    couponCode?: string;
    customerNotes?: string;
    manualPaymentRef?: string;
    successUrl?: string;
    cancelUrl?: string;
  }): Promise<CreateCheckoutResponse> => {
    const res = await apiClient.post<Envelope<CreateCheckoutResponse>>(
      "/api/v1/payments/checkout",
      payload,
    );
    return res.data;
  },

  verifyPayment: async (payload: {
    orderId: string;
    provider?: string;
    sessionId?: string;
    paypalOrderId?: string;
  }): Promise<VerifyPaymentResponse> => {
    const res = await apiClient.post<Envelope<VerifyPaymentResponse>>(
      "/api/v1/payments/verify",
      payload,
    );
    return res.data;
  },

  cancelOrder: async (orderId: string): Promise<OrderRecord> => {
    const res = await apiClient.post<Envelope<OrderRecord>>(
      `/api/v1/payments/orders/${orderId}/cancel`,
      {},
    );
    return res.data;
  },

  // Buyer Endpoints
  getBuyerOrders: async (params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  } = {}): Promise<{ items: OrderRecord[]; pagination: PaginationMeta }> => {
    const res = await apiClient.get<Envelope<OrderRecord[]>>("/api/v1/orders/my", {
      params: {
        ...(params.page ? { page: params.page } : {}),
        ...(params.limit ? { limit: params.limit } : {}),
        ...(params.status && params.status !== "all" ? { status: params.status } : {}),
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
      },
    });
    return {
      items: res.data || [],
      pagination: res.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 },
    };
  },

  getBuyerOrderById: async (id: string): Promise<OrderRecord> => {
    const res = await apiClient.get<Envelope<OrderRecord>>(`/api/v1/orders/my/${id}`);
    return res.data;
  },

  getBuyerTransactions: async (params: {
    page?: number;
    limit?: number;
  } = {}): Promise<{ items: PaymentTransactionRecord[]; pagination: PaginationMeta }> => {
    const res = await apiClient.get<Envelope<PaymentTransactionRecord[]>>(
      "/api/v1/payments/my",
      {
        params: {
          ...(params.page ? { page: params.page } : {}),
          ...(params.limit ? { limit: params.limit } : {}),
        },
      },
    );
    return {
      items: res.data || [],
      pagination: res.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 },
    };
  },

  getBuyerRefunds: async (params: {
    page?: number;
    limit?: number;
    status?: string;
  } = {}): Promise<{ items: RefundRecord[]; pagination: PaginationMeta }> => {
    const res = await apiClient.get<Envelope<RefundRecord[]>>("/api/v1/refunds/my", {
      params: {
        ...(params.page ? { page: params.page } : {}),
        ...(params.limit ? { limit: params.limit } : {}),
        ...(params.status && params.status !== "all" ? { status: params.status } : {}),
      },
    });
    return {
      items: res.data || [],
      pagination: res.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 },
    };
  },

  requestRefund: async (payload: {
    orderId: string;
    orderItemId?: string | null;
    reason:
      | "broken_file"
      | "misleading_preview"
      | "accidental_purchase"
      | "license_incompatibility"
      | "unauthorized_transaction"
      | "other";
    reasonDetails: string;
  }): Promise<RefundRecord> => {
    const res = await apiClient.post<Envelope<RefundRecord>>("/api/v1/refunds", payload);
    return res.data;
  },

  // Seller Finance & Payout Endpoints
  getSellerFinanceSummary: async (): Promise<SellerFinanceSummary> => {
    const res = await apiClient.get<Envelope<SellerFinanceSummary>>(
      "/api/v1/seller/finance/summary",
    );
    return res.data;
  },

  getSellerSales: async (params: {
    page?: number;
    limit?: number;
    status?: string;
    payoutStatus?: string;
    provider?: string;
    search?: string;
  } = {}): Promise<{
    items: OrderItemRecord[];
    pagination: PaginationMeta;
    summary: SellerFinanceSummary;
  }> => {
    const res = await apiClient.get<
      Envelope<OrderItemRecord[]> & { summary: SellerFinanceSummary }
    >("/api/v1/seller/finance/sales", {
      params: {
        ...(params.page ? { page: params.page } : {}),
        ...(params.limit ? { limit: params.limit } : {}),
        ...(params.status && params.status !== "all" ? { status: params.status } : {}),
        ...(params.payoutStatus && params.payoutStatus !== "all"
          ? { payoutStatus: params.payoutStatus }
          : {}),
        ...(params.provider && params.provider !== "all"
          ? { provider: params.provider }
          : {}),
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
      },
    });
    return {
      items: res.data || [],
      pagination: res.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 },
      summary: res.summary,
    };
  },

  getSellerPayoutProfile: async (): Promise<SellerPayoutProfileResponse> => {
    const res = await apiClient.get<Envelope<SellerPayoutProfileResponse>>(
      "/api/v1/seller/payouts/profile",
    );
    return res.data;
  },

  updateSellerPayoutProfile: async (payload: {
    preferredMethod: "stripe_connect" | "paypal" | "wise" | "bank_transfer" | "manual";
    accountHolderName: string;
    destinationDetails: Record<string, unknown>;
  }) => {
    const res = await apiClient.put<Envelope<SellerPayoutProfileResponse["profile"]>>(
      "/api/v1/seller/payouts/profile",
      payload,
    );
    return res.data;
  },

  getSellerPayouts: async (params: {
    page?: number;
    limit?: number;
    status?: string;
  } = {}): Promise<{
    items: SellerPayoutRecord[];
    pagination: PaginationMeta;
    summary: {
      currency: { code: string; symbol: string; name: string };
      availableBalance: number;
      pendingBalance: number;
      processingPayouts: number;
      totalPaidOut: number;
      totalPaymentReceived: number;
      totalPlatformDeduction: number;
      totalNetEarnings: number;
      appliedCommissionRate: number;
      isCustomCommissionRate: boolean;
      payoutMinimum: number;
      canRequestPayout: boolean;
    };
  }> => {
    const res = await apiClient.get<
      Envelope<SellerPayoutRecord[]> & {
        summary: {
          currency: { code: string; symbol: string; name: string };
          availableBalance: number;
          pendingBalance: number;
          processingPayouts: number;
          totalPaidOut: number;
          totalPaymentReceived: number;
          totalPlatformDeduction: number;
          totalNetEarnings: number;
          appliedCommissionRate: number;
          isCustomCommissionRate: boolean;
          payoutMinimum: number;
          canRequestPayout: boolean;
        };
      }
    >("/api/v1/seller/payouts", {
      params: {
        ...(params.page ? { page: params.page } : {}),
        ...(params.limit ? { limit: params.limit } : {}),
        ...(params.status && params.status !== "all" ? { status: params.status } : {}),
      },
    });
    return {
      items: res.data || [],
      pagination: res.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 },
      summary: res.summary,
    };
  },

  requestSellerPayout: async (payload: {
    method?: "stripe_connect" | "paypal" | "wise" | "bank_transfer" | "manual";
    destinationDetails?: Record<string, unknown>;
    notes?: string;
  }): Promise<SellerPayoutRecord> => {
    const res = await apiClient.post<Envelope<SellerPayoutRecord>>(
      "/api/v1/seller/payouts/request",
      payload,
    );
    return res.data;
  },
};
