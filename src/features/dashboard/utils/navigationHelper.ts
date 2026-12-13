// src/features/dashboard/utils/navigationHelper.ts
import type { DashboardNavItem, BreadcrumbTrailItem } from "../types/index.ts";
import type { User } from "@/types/user.ts";

export interface UserPortalAccess {
    hasBothRoles: boolean;
    canAccessSeller: boolean;
    canAccessBuyer: boolean;
    defaultPortal: "seller" | "buyer";
    primaryRole: string;
}

/**
 * Evaluates user permissions based on database role / roles array.
 * - hasBothRoles: true if user is an admin, or has both seller and buyer roles.
 * - If hasBothRoles is true, side navigation displays both portal switcher tabs.
 * - If hasBothRoles is false, the tabs are hidden and only the navigation for their role is rendered.
 */
export function getUserPortalAccess(user: User | null, currentPath = ""): UserPortalAccess {
    if (!user) {
        // Fallback for unauthenticated dev view: adapt based on current path preview
        const isSellerPath = currentPath.includes("/seller");
        return {
            hasBothRoles: false,
            canAccessSeller: isSellerPath,
            canAccessBuyer: !isSellerPath,
            defaultPortal: isSellerPath ? "seller" : "buyer",
            primaryRole: "guest",
        };
    }

    const rawRoles: string[] = [];
    if (user.role) {
        rawRoles.push(String(user.role).toLowerCase().trim());
    }
    if (Array.isArray(user.roles)) {
        user.roles.forEach((r) => {
            if (r) rawRoles.push(String(r).toLowerCase().trim());
        });
    }

    const rolesSet = new Set(rawRoles);

    // Database role IDs: 1 = admin, 2 = seller, 3 = buyer/customer; seller_members: 4 = manager, 5 = user, 6 = analyst, or custom store roles
    const isAdmin = rolesSet.has("admin") || user.role_id === 1;
    const isStoreTeam =
        user.account_type === "seller_member" ||
        rolesSet.has("manager") ||
        rolesSet.has("store_manager") ||
        rolesSet.has("user") ||
        rolesSet.has("content_uploader") ||
        rolesSet.has("analyst") ||
        [4, 5, 6].includes(user.role_id || 0) ||
        Boolean(user.seller_id || user.parent_seller_id);
    const hasAvailableStores = (user.available_stores?.length ?? 0) > 0;
    const hasMainAccount =
        user.has_main_account !== undefined
            ? Boolean(user.has_main_account)
            : !isStoreTeam;
    const isSeller =
        isAdmin ||
        rolesSet.has("seller") ||
        user.role_id === 2 ||
        Boolean(user.sellerProfile) ||
        isStoreTeam ||
        hasAvailableStores;

    // Pure store team members (has_main_account === false) are bound strictly to Seller Portal(s).
    // Main platform users have Buyer capabilities AND Seller capabilities whenever they own or belong to a store.
    const canAccessBuyer = isAdmin || hasMainAccount;
    const canAccessSeller = isAdmin || isSeller;
    const hasBothRoles = canAccessSeller && canAccessBuyer;

    let defaultPortal: "seller" | "buyer" = "buyer";
    if (canAccessSeller) {
        defaultPortal = "seller";
    } else {
        defaultPortal = "buyer";
    }

    return {
        hasBothRoles,
        canAccessSeller,
        canAccessBuyer,
        defaultPortal,
        primaryRole: user.role || (canAccessSeller ? "seller" : "buyer"),
    };
}

export function findNavTrail(
    items: DashboardNavItem[],
    pathname: string,
    ancestors: { label: string; path: string; id: string }[] = []
): { item: DashboardNavItem; breadcrumbs: BreadcrumbTrailItem[]; parentIds: string[] } | null {
    for (const item of items) {
        const currentTrail = [...ancestors, { label: item.label, path: item.path, id: item.id }];

        if (item.children && item.children.length > 0) {
            const childResult = findNavTrail(item.children, pathname, currentTrail);
            if (childResult) {
                return childResult;
            }
        }

        if (item.path === pathname) {
            return {
                item,
                breadcrumbs: currentTrail.map((b) => ({ label: b.label, path: b.path })),
                parentIds: ancestors.map((a) => a.id),
            };
        }
    }
    return null;
}
