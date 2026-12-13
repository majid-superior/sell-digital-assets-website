// src/routes/ProtectedRoute.tsx
import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth.ts";
import { Spinner } from "@/components/ui/Spinner.tsx";
import type { UserRole } from "@/types/user.ts";

export interface ProtectedRouteProps {
    allowedRoles?: UserRole[];
    redirectPath?: string;
    children?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
    allowedRoles,
    redirectPath = "/signin",
    children,
}) => {
    const { isAuthenticated, user, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background text-on-surface">
                <Spinner size="lg" aria-label="Authenticating session" />
            </div>
        );
    }

    if (!isAuthenticated || !user) {
        return <Navigate to={redirectPath} state={{ from: location }} replace />;
    }

    if (allowedRoles && allowedRoles.length > 0) {
        const normalizedUserRole = String(user.role || "").toLowerCase();
        const userRolesList = Array.isArray(user.roles)
            ? user.roles.map((r) => String(r).toLowerCase())
            : [normalizedUserRole];

        const isSellerProtected = allowedRoles.some((r) => {
            const lower = String(r).toLowerCase();
            return lower === "seller" || lower === "analyst" || lower === "manager" || lower === "user" || lower === "store_manager" || lower === "content_uploader";
        });
        const isStoreTeamMember =
            user.account_type === "seller_member" ||
            Boolean(user.seller_id || user.parent_seller_id) ||
            [4, 5, 6].includes(user.role_id || 0);
        const hasMainAccount =
            user.has_main_account !== undefined
                ? Boolean(user.has_main_account)
                : !isStoreTeamMember;
        const hasAvailableStores = (user.available_stores?.length ?? 0) > 0;
        const hasSellerIdentity =
            user.role_id === 2 || Boolean(user.sellerProfile) || hasAvailableStores;
        const hasAdminIdentity = user.role_id === 1 || normalizedUserRole === "admin" || userRolesList.includes("admin");

        const isRoleAllowed =
            hasAdminIdentity ||
            allowedRoles.some((role) => {
                const lower = String(role).toLowerCase();
                if (lower === "buyer" && isStoreTeamMember && !hasMainAccount) return false;
                return lower === normalizedUserRole || userRolesList.includes(lower);
            }) ||
            (isSellerProtected && (isStoreTeamMember || hasSellerIdentity));

        if (!isRoleAllowed) {
            // Redirect store team members to their seller studio; others to home
            return <Navigate to={isStoreTeamMember ? "/dashboard/seller/overview" : "/"} replace />;
        }
    }

    return children ? <>{children}</> : <Outlet />;
};

export default ProtectedRoute;
