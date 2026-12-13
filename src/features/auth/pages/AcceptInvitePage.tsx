// src/features/auth/pages/AcceptInvitePage.tsx
import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { authService } from "@/services/v1/authService.ts";
import { useAuth } from "@/hooks/useAuth.ts";
import { useTheme } from "@/hooks/useTheme.ts";
import { Icons } from "@/lib/icons/index.ts";
import { Button, Input, Label, Skeleton, Badge } from "@/components/ui/index.ts";
import { getHumanErrorMessage } from "@/utils/errors.ts";

const acceptPasswordSchema = z.object({
    name: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
    password: z.string().min(8, "Password must be at least 8 characters long").max(128),
});

export const AcceptInvitePage: React.FC = () => {
    const [searchParams] = useSearchParams();
    const rawToken = searchParams.get("token")?.trim() || "";
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { theme, toggleTheme } = useTheme();
    const { isAuthenticated, user } = useAuth();

    const [fullName, setFullName] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [nameInitialized, setNameInitialized] = useState(false);

    const {
        data: invite,
        isLoading,
        error,
    } = useQuery({
        queryKey: ["auth", "invite-verify", rawToken],
        queryFn: () => authService.verifyInvitationToken(rawToken),
        enabled: Boolean(rawToken),
        retry: false,
    });

    if (invite && !nameInitialized) {
        setNameInitialized(true);
        setFullName(invite.name || "");
    }

    const isSignedInAsInvitee = Boolean(
        isAuthenticated &&
            user &&
            invite &&
            user.email.toLowerCase().trim() === invite.email.toLowerCase().trim()
    );

    const acceptMutation = useMutation({
        mutationFn: async () => {
            if (!invite) {
                throw new Error("Invitation details are unavailable.");
            }

            // If user is already signed in with this exact email, accept & switch in-session!
            if (isSignedInAsInvitee) {
                const res = await authService.respondToInvitation(invite.memberId, "accept");
                if (res.acceptedStoreSellerId) {
                    await authService.switchStore({ targetSellerId: res.acceptedStoreSellerId });
                    queryClient.removeQueries({ queryKey: ["seller"] });
                    queryClient.removeQueries({ queryKey: ["seller-users"] });
                    queryClient.removeQueries({ queryKey: ["coupons"] });
                    await queryClient.invalidateQueries();
                }
                return { mode: "switched" as const, storeTitle: invite.storeTitle };
            }

            if (invite.requiresPassword) {
                const parsed = acceptPasswordSchema.safeParse({
                    name: fullName.trim() || invite.name,
                    password,
                });
                if (!parsed.success) {
                    throw new Error(
                        parsed.error.issues[0]?.message ||
                            "Please enter your name and a valid password."
                    );
                }

                const accepted = await authService.acceptInvitationByToken({
                    token: rawToken,
                    name: parsed.data.name,
                    password: parsed.data.password,
                });

                return {
                    mode: accepted.autoSignedIn ? ("auto-signed-in" as const) : ("sign-in-next" as const),
                    storeTitle: accepted.storeTitle || invite.storeTitle,
                };
            }

            const accepted = await authService.acceptInvitationByToken({
                token: rawToken,
            });

            return {
                mode: accepted.autoSignedIn ? ("auto-signed-in" as const) : ("sign-in-next" as const),
                storeTitle: accepted.storeTitle || invite.storeTitle,
            };
        },
        onSuccess: (result) => {
            if (result.mode === "switched" || result.mode === "auto-signed-in") {
                toast.success("Welcome to the Store Team!", {
                    description: `You now have active access to "${result.storeTitle}".`,
                });
                void navigate("/dashboard/seller/overview", { replace: true });
                return;
            }

            toast.success("Store Invitation Accepted!", {
                description: `Sign in with your AssetDrop password to access "${result.storeTitle}".`,
            });
            void navigate("/signin?redirect=/dashboard/seller/overview", { replace: true });
        },
        onError: (err: unknown) => {
            toast.error("Unable to Accept Invitation", {
                description: getHumanErrorMessage(
                    err,
                    "Could not accept this store invitation. Please try again."
                ),
            });
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        acceptMutation.mutate();
    };

    const errorDescription = error
        ? getHumanErrorMessage(error, "This invitation link is invalid or has expired.")
        : !rawToken
          ? "No invitation token was found in the URL."
          : null;

    return (
        <div className="min-h-dvh flex flex-col bg-background text-on-surface transition-colors duration-200">
            <header className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between">
                <Link
                    to="/"
                    className="flex items-center gap-2.5 font-bold text-xl tracking-tight text-on-surface hover:opacity-90 transition-opacity"
                >
                    <img
                        src="/logo.png"
                        alt="AssetDrop"
                        className="w-9 h-9 rounded-xl object-contain shadow-xs shrink-0"
                    />
                    <span className="flex items-center">
                        Asset<span className="text-primary font-extrabold">Drop</span>
                    </span>
                </Link>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
                        className="p-2 rounded-full text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors cursor-pointer"
                    >
                        {theme === "dark" ? (
                            <Icons.ThemeLight size={19} aria-hidden="true" />
                        ) : (
                            <Icons.ThemeDark size={19} aria-hidden="true" />
                        )}
                    </button>

                    <Link
                        to="/signin"
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high px-3 py-1.5 rounded-full transition-colors"
                    >
                        <span>Sign In</span>
                    </Link>
                </div>
            </header>

            <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
                <div className="w-full max-w-md rounded-2xl border border-outline-variant/40 bg-surface p-5 sm:p-7 shadow-lg space-y-5">
                    {isLoading ? (
                        <div className="space-y-4" aria-hidden="true">
                            <Skeleton className="w-12 h-12 rounded-2xl" />
                            <Skeleton className="h-7 w-3/4 rounded-lg" />
                            <Skeleton className="h-16 w-full rounded-xl" />
                            <Skeleton className="h-11 w-full rounded-xl" />
                        </div>
                    ) : errorDescription || !invite ? (
                        <div className="space-y-4 text-center py-2">
                            <div className="w-12 h-12 rounded-2xl bg-error/10 text-error flex items-center justify-center mx-auto">
                                <Icons.AlertCircle size={24} aria-hidden="true" />
                            </div>
                            <div className="space-y-1.5">
                                <h1 className="text-xl font-bold text-on-surface">
                                    Invitation Unavailable
                                </h1>
                                <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                                    {errorDescription}
                                </p>
                            </div>
                            <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
                                <Button
                                    type="button"
                                    onClick={() => void navigate("/signin")}
                                    className="cursor-pointer w-full sm:w-auto"
                                >
                                    Go to Sign In
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => void navigate("/")}
                                    className="cursor-pointer w-full sm:w-auto"
                                >
                                    Back to Marketplace
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="space-y-2">
                                <div className="w-11 h-11 rounded-2xl bg-primary/15 text-primary flex items-center justify-center">
                                    <Icons.Store size={22} aria-hidden="true" />
                                </div>
                                <h1 className="text-xl sm:text-2xl font-bold text-on-surface">
                                    Join {invite.storeTitle}
                                </h1>
                                <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                                    <strong className="text-on-surface">{invite.sellerName}</strong>{" "}
                                    has invited <strong className="text-on-surface">{invite.email}</strong>{" "}
                                    to collaborate on this store.
                                </p>
                            </div>

                            <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/30 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-xs text-on-surface-variant">Assigned Store Role</p>
                                    <p className="text-sm font-bold text-on-surface truncate">
                                        {invite.roleName}
                                    </p>
                                </div>
                                <Badge variant="primary" size="sm">
                                    {invite.role}
                                </Badge>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                {!isSignedInAsInvitee && invite.requiresPassword && (
                                    <>
                                        <div className="space-y-1.5">
                                            <Label htmlFor="invite-name" className="text-xs font-medium">
                                                Your Name
                                            </Label>
                                            <Input
                                                id="invite-name"
                                                name="name"
                                                type="text"
                                                autoComplete="name"
                                                value={fullName}
                                                onChange={(e) => setFullName(e.target.value)}
                                                required
                                                disabled={acceptMutation.isPending}
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label htmlFor="invite-password" className="text-xs font-medium">
                                                Create Store Password
                                            </Label>
                                            <span
                                                id="invite-password-hint"
                                                className="block text-[11px] text-on-surface-variant"
                                            >
                                                Must contain at least 8 characters.
                                            </span>
                                            <div className="relative">
                                                <Input
                                                    id="invite-password"
                                                    name="password"
                                                    type={showPassword ? "text" : "password"}
                                                    autoComplete="new-password"
                                                    aria-describedby="invite-password-hint"
                                                    value={password}
                                                    onChange={(e) => setPassword(e.target.value)}
                                                    placeholder="Create a secure password"
                                                    required
                                                    minLength={8}
                                                    disabled={acceptMutation.isPending}
                                                    className="pr-10"
                                                />
                                                <button
                                                    type="button"
                                                    aria-pressed={showPassword}
                                                    onClick={() => setShowPassword((prev) => !prev)}
                                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
                                                >
                                                    {showPassword ? (
                                                        <Icons.EyeOff size={16} aria-hidden="true" />
                                                    ) : (
                                                        <Icons.Eye size={16} aria-hidden="true" />
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </>
                                )}

                                {!isSignedInAsInvitee && invite.hasMainAccount && (
                                    <p className="text-xs text-on-surface-variant bg-surface-container-low p-3 rounded-xl border border-outline-variant/25 leading-relaxed">
                                        Your email is already linked to an AssetDrop account. Accepting
                                        connects <strong className="text-on-surface">{invite.storeTitle}</strong>{" "}
                                        to your Store Switcher using your existing password.
                                    </p>
                                )}

                                <Button
                                    type="submit"
                                    disabled={acceptMutation.isPending}
                                    className="w-full cursor-pointer"
                                >
                                    {acceptMutation.isPending
                                        ? "Activating Store Access..."
                                        : isSignedInAsInvitee
                                          ? `Accept & Open ${invite.storeTitle}`
                                          : "Accept Store Invitation"}
                                </Button>
                            </form>
                        </>
                    )}
                </div>
            </main>
        </div>
    );
};

export default AcceptInvitePage;
