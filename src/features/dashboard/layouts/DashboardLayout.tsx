// src/features/dashboard/layouts/DashboardLayout.tsx
import React, { useState, useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth.ts";
import { authService } from "@/services/v1/authService.ts";
import { getHumanErrorMessage } from "@/utils/errors.ts";
import { Icons } from "@/lib/icons/index.ts";
import { Button } from "@/components/ui/Button.tsx";
import type { PendingStoreInvite } from "@/types/user.ts";
import { DashboardSidenav } from "../components/DashboardSidenav.tsx";
import { DashboardHeader } from "../components/DashboardHeader.tsx";
import { DashboardFooter } from "../components/DashboardFooter.tsx";
import { getUserPortalAccess } from "../utils/navigationHelper.ts";

export const DashboardLayout: React.FC = () => {
    const { user } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
    const [respondingInviteId, setRespondingInviteId] = useState<string | null>(null);

    const pendingInvites = user?.pending_invites ?? [];

    // Guard single-role users from accessing unauthorized portal routes
    useEffect(() => {
        if (!user) return;
        const access = getUserPortalAccess(user, location.pathname);
        if (!access.hasBothRoles) {
            if (!access.canAccessSeller && location.pathname.startsWith("/dashboard/seller")) {
                void navigate("/dashboard/buyer/library/downloads", { replace: true });
            } else if (!access.canAccessBuyer && location.pathname.startsWith("/dashboard/buyer")) {
                void navigate("/dashboard/seller/overview", { replace: true });
            }
        }
    }, [user, location.pathname, navigate]);

    // Close mobile drawer on Escape key press
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && mobileDrawerOpen) {
                setMobileDrawerOpen(false);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [mobileDrawerOpen]);

    // Prevent body scroll when mobile drawer is open
    useEffect(() => {
        if (mobileDrawerOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [mobileDrawerOpen]);

    const handleRespondInvite = async (
        invite: PendingStoreInvite,
        action: "accept" | "decline",
        switchImmediately = false
    ) => {
        if (respondingInviteId) return;
        try {
            setRespondingInviteId(invite.memberId);
            const result = await authService.respondToInvitation(invite.memberId, action);
            if (action === "accept") {
                if (switchImmediately && result.acceptedStoreSellerId) {
                    await authService.switchStore({
                        targetSellerId: result.acceptedStoreSellerId,
                    });
                    queryClient.removeQueries({ queryKey: ["seller"] });
                    queryClient.removeQueries({ queryKey: ["seller-users"] });
                    queryClient.removeQueries({ queryKey: ["coupons"] });
                    await queryClient.invalidateQueries();
                    toast.success("Joined & Switched Store!", {
                        description: `You are now collaborating on "${invite.storeTitle}" as ${invite.roleName}.`,
                    });
                    void navigate("/dashboard/seller/overview");
                } else {
                    await queryClient.invalidateQueries();
                    toast.success("Store Invitation Accepted", {
                        description: `"${invite.storeTitle}" is now available in your sidebar Store Switcher.`,
                    });
                }
            } else {
                await queryClient.invalidateQueries();
                toast.info("Invitation Declined", {
                    description: `Declined invitation from "${invite.storeTitle}".`,
                });
            }
        } catch (err) {
            toast.error("Unable to Process Invitation", {
                description: getHumanErrorMessage(
                    err,
                    "Could not update invitation status right now. Please try again."
                ),
            });
        } finally {
            setRespondingInviteId(null);
        }
    };

    return (
        <div className="min-h-screen flex bg-background text-on-surface transition-colors duration-200">
            {/* 1. Desktop Fixed Sidebar (lg+) */}
            <aside className="hidden lg:block w-56 xl:w-60 shrink-0 border-r border-outline-variant/30 sticky top-0 h-screen overflow-hidden">
                <DashboardSidenav />
            </aside>

            {/* 2. Mobile Drawer & Backdrop (< lg) */}
            {mobileDrawerOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Mobile Navigation"
                    className="fixed inset-0 z-50 lg:hidden"
                >
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300"
                        onClick={() => setMobileDrawerOpen(false)}
                        aria-hidden="true"
                    />

                    {/* Sliding Drawer Container */}
                    <div className="fixed inset-y-0 left-0 w-60 max-w-[85vw] z-50 bg-surface shadow-2xl transition-transform duration-300">
                        <DashboardSidenav onClose={() => setMobileDrawerOpen(false)} />
                    </div>
                </div>
            )}

            {/* 3. Main Dashboard Workspace (Header + Body + Footer) */}
            <div className="flex-1 flex flex-col min-w-0">
                <DashboardHeader onMenuClick={() => setMobileDrawerOpen(true)} />

                {/* Dashboard Main Outlet Body */}
                <main role="main" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-4">
                    {pendingInvites.length > 0 && (
                        <div className="space-y-2.5" role="status" aria-live="polite">
                            {pendingInvites.map((invite) => {
                                const isBusy = respondingInviteId === invite.memberId;
                                return (
                                    <div
                                        key={invite.memberId}
                                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-primary/30 bg-primary/8 transition-colors duration-150"
                                    >
                                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                                                <Icons.Store size={18} aria-hidden="true" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-xs sm:text-sm font-bold text-on-surface">
                                                    Store Team Invitation: {invite.storeTitle}
                                                </p>
                                                <p className="text-xs text-on-surface-variant mt-0.5">
                                                    <strong className="text-on-surface">{invite.sellerName}</strong>{" "}
                                                    invited you to collaborate as{" "}
                                                    <strong className="text-primary">{invite.roleName}</strong>.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                                            <Button
                                                type="button"
                                                size="sm"
                                                disabled={isBusy}
                                                onClick={() => void handleRespondInvite(invite, "accept", true)}
                                                className="cursor-pointer text-xs h-8 px-3"
                                            >
                                                {isBusy ? "Joining..." : "Accept & Open Store"}
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                disabled={isBusy}
                                                onClick={() => void handleRespondInvite(invite, "accept", false)}
                                                className="cursor-pointer text-xs h-8 px-3"
                                            >
                                                Accept Only
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                disabled={isBusy}
                                                onClick={() => void handleRespondInvite(invite, "decline", false)}
                                                className="cursor-pointer text-xs h-8 px-2.5 text-on-surface-variant hover:text-error"
                                            >
                                                Decline
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    <Outlet />
                </main>

                <DashboardFooter />
            </div>
        </div>
    );
};

export default DashboardLayout;
