// src/services/queryKeys.ts

/**
 * Global Query Key Factory for TanStack React Query.
 * Provides consistent, type-safe query keys across the entire frontend.
 */
export const queryKeys = {
    auth: {
        all: ["auth"] as const,
        currentUser: () => [...queryKeys.auth.all, "currentUser"] as const,
        session: () => [...queryKeys.auth.all, "session"] as const,
    },
    assets: {
        all: ["assets"] as const,
        lists: () => [...queryKeys.assets.all, "list"] as const,
        list: (filters: Record<string, string | number | boolean | undefined> = {}) =>
            [...queryKeys.assets.lists(), filters] as const,
        details: () => [...queryKeys.assets.all, "detail"] as const,
        detail: (idOrSlug: string) =>
            [...queryKeys.assets.details(), idOrSlug] as const,
        featured: () => [...queryKeys.assets.all, "featured"] as const,
        curated: (categorySlug?: string) =>
            [...queryKeys.assets.all, "curated", categorySlug || "all"] as const,
        topWeeklyDownloads: (limit = 6) =>
            [...queryKeys.assets.all, "top-weekly-downloads", limit] as const,
        marketplaceStats: () =>
            [...queryKeys.assets.all, "marketplace-stats"] as const,
        featuredCreators: (limit = 4) =>
            [...queryKeys.assets.all, "featured-creators", limit] as const,
        licenseTiers: () =>
            [...queryKeys.assets.all, "license-tiers"] as const,
        bySeller: (sellerId: string) =>
            [...queryKeys.assets.all, "seller", sellerId] as const,
        sellerLists: () => [...queryKeys.assets.all, "seller-list"] as const,
        sellerList: (params: Record<string, string | number | boolean | undefined> = {}) =>
            [...queryKeys.assets.sellerLists(), params] as const,
        sellerDetails: () => [...queryKeys.assets.all, "seller-detail"] as const,
        sellerDetail: (id: string) =>
            [...queryKeys.assets.sellerDetails(), id] as const,
    },
    categories: {
        all: ["categories"] as const,
        tree: () => [...queryKeys.categories.all, "tree"] as const,
        adminTree: () => [...queryKeys.categories.all, "admin", "tree"] as const,
        taxonomy: () => [...queryKeys.categories.all, "taxonomy"] as const,
        detail: (id: string | number) => [...queryKeys.categories.all, "detail", String(id)] as const,
    },
    licenses: {
        all: ["licenses"] as const,
        buyer: () => [...queryKeys.licenses.all, "buyer"] as const,
        details: () => [...queryKeys.licenses.all, "detail"] as const,
        detail: (key: string) => [...queryKeys.licenses.details(), key] as const,
    },
    downloads: {
        all: ["downloads"] as const,
        history: () => [...queryKeys.downloads.all, "history"] as const,
    },
    dashboard: {
        all: ["dashboard"] as const,
        navigation: (role?: string, userId?: string) =>
            [...queryKeys.dashboard.all, "navigation", role ?? "user", userId ?? "me"] as const,
    },
    notifications: {
        all: ["notifications"] as const,
        list: (params: Record<string, string | number | boolean | undefined> = {}) =>
            [...queryKeys.notifications.all, "list", params] as const,
    },
    banners: {
        all: ["banners"] as const,
        active: () => [...queryKeys.banners.all, "active"] as const,
    },
    sellerUsers: {
        all: ["seller-users"] as const,
        list: () => [...queryKeys.sellerUsers.all, "list"] as const,
        roles: (includeInactive = false) => [...queryKeys.sellerUsers.all, "roles", includeInactive] as const,
        permissionsCatalog: () => [...queryKeys.sellerUsers.all, "permissionsCatalog"] as const,
        rolePermissions: (includeInactive = false) => [...queryKeys.sellerUsers.all, "rolePermissions", includeInactive] as const,
    },
    coupons: {
        all: ["coupons"] as const,
        sellerList: (params: Record<string, string | number | boolean | undefined> = {}) =>
            [...queryKeys.coupons.all, "sellerList", params] as const,
        detail: (id: string) => [...queryKeys.coupons.all, "detail", id] as const,
    },
    payments: {
        all: ["payments"] as const,
        providers: () => [...queryKeys.payments.all, "providers"] as const,
        buyerOrders: (params: Record<string, string | number | boolean | undefined> = {}) =>
            [...queryKeys.payments.all, "buyerOrders", params] as const,
        buyerTransactions: (params: Record<string, string | number | boolean | undefined> = {}) =>
            [...queryKeys.payments.all, "buyerTransactions", params] as const,
        buyerRefunds: (params: Record<string, string | number | boolean | undefined> = {}) =>
            [...queryKeys.payments.all, "buyerRefunds", params] as const,
        sellerSummary: () => [...queryKeys.payments.all, "sellerSummary"] as const,
        sellerSales: (params: Record<string, string | number | boolean | undefined> = {}) =>
            [...queryKeys.payments.all, "sellerSales", params] as const,
        sellerPayoutProfile: () => [...queryKeys.payments.all, "sellerPayoutProfile"] as const,
        sellerPayouts: (params: Record<string, string | number | boolean | undefined> = {}) =>
            [...queryKeys.payments.all, "sellerPayouts", params] as const,
    },
} as const;

export default queryKeys;
