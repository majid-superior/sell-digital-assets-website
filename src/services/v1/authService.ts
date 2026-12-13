// src/services/v1/authService.ts
import { apiClient, ApiError, NetworkError, TimeoutError } from "@/services/api.ts";
import {
    AuthenticationError,
    type SignInCredentials,
    type SignUpCredentials,
    type AuthResponse,
} from "@/features/auth/types.ts";
import type {
    User,
    UserRole,
    AvailableStoreWorkspace,
    PendingStoreInvite,
    InvitationVerificationDetails,
    AcceptInvitationResult,
} from "@/types/user.ts";

const TOKEN_KEY = "auth_token";
const REFRESH_TOKEN_KEY = "auth_refresh_token";
const USER_KEY = "auth_user";
export const LAST_ACTIVITY_KEY = "auth_last_activity";

class AuthService {
    /**
     * Normalizes backend user representation to marketplace User interface.
     */
    normalizeUser(user: Partial<User> & {
        name?: string;
        display_name?: string;
        role?: string;
        roles?: string[];
        role_id?: number;
        account_type?: "user" | "seller_member";
        accountType?: "user" | "seller_member";
        seller_id?: string | null;
        sellerId?: string | null;
        parent_seller_id?: string | null;
        parentSellerId?: string | null;
        storefront_id?: string | null;
        store_title?: string | null;
        has_main_account?: boolean;
        principal_user_id?: string | null;
        main_account_role?: string | null;
        active_store_id?: string | null;
        available_stores?: AvailableStoreWorkspace[];
        pending_invites?: PendingStoreInvite[];
        allowed_permissions?: string[];
        allowedPermissions?: string[];
        permissions?: string[];
    }): User {
        const displayName =
            user.displayName ||
            user.display_name ||
            user.name ||
            user.email?.split("@")[0] ||
            "User";
        const url = typeof user.url === "string" ? user.url.trim().toLowerCase() : "";

        let role: UserRole = "buyer";
        const rawRole = (user.role || "").toLowerCase().trim();
        const roleId = user.role_id;
        const sellerId =
            user.seller_id ||
            user.sellerId ||
            user.parent_seller_id ||
            user.parentSellerId ||
            null;

        if (roleId === 1 || rawRole === "admin") {
            role = "admin";
        } else if (roleId === 2 || rawRole === "seller") {
            role = "seller";
        } else if (roleId === 4 || rawRole === "manager" || rawRole === "store_manager") {
            role = "manager";
        } else if (roleId === 5 || rawRole === "user" || rawRole === "content_uploader") {
            role = "user";
        } else if (roleId === 6 || rawRole === "analyst") {
            role = "analyst";
        } else if (roleId === 3 || rawRole === "buyer" || rawRole === "customer") {
            role = "buyer";
        } else if (rawRole) {
            role = rawRole as UserRole;
        }

        const isStoreTeam =
            user.account_type === "seller_member" ||
            user.accountType === "seller_member" ||
            role === "manager" ||
            role === "user" ||
            role === "store_manager" ||
            role === "content_uploader" ||
            role === "analyst" ||
            Boolean(sellerId);

        const accountType: "user" | "seller_member" = isStoreTeam ? "seller_member" : "user";
        const availableStores = Array.isArray(user.available_stores) ? user.available_stores : [];
        const pendingInvites = Array.isArray(user.pending_invites) ? user.pending_invites : [];
        const hasMainAccount =
            user.has_main_account !== undefined
                ? Boolean(user.has_main_account)
                : accountType === "user";

        const rolesSet = new Set<string>(
            Array.isArray(user.roles) && user.roles.length > 0 ? user.roles : [role]
        );
        if (role === "seller" || availableStores.length > 0 || isStoreTeam) {
            rolesSet.add("seller");
        }
        if (role === "admin") {
            rolesSet.add("admin");
            rolesSet.add("seller");
            rolesSet.add("buyer");
        }
        if (hasMainAccount) {
            rolesSet.add("buyer");
        }

        const allowedPerms: string[] = user.allowed_permissions || user.allowedPermissions || [];
        const permissions: string[] = user.permissions || allowedPerms;

        const resolvedActiveStoreId =
            user.active_store_id !== undefined
                ? user.active_store_id
                : sellerId || (role === "seller" || role === "admin" ? String(user.id || "") : null);

        return {
            id: String(user.id || ""),
            url,
            email: user.email || "",
            displayName,
            name: user.name || displayName,
            role,
            roles: Array.from(rolesSet),
            role_id: roleId,
            account_type: accountType,
            seller_id: sellerId,
            parent_seller_id: sellerId,
            storefront_id: user.storefront_id ?? null,
            store_title: user.store_title ?? null,
            has_main_account: hasMainAccount,
            principal_user_id:
                user.principal_user_id ?? (accountType === "user" ? String(user.id || "") : null),
            main_account_role:
                user.main_account_role ?? (accountType === "user" ? role : null),
            active_store_id: resolvedActiveStoreId,
            available_stores: availableStores,
            pending_invites: pendingInvites,
            allowed_permissions: allowedPerms,
            permissions,
            avatarUrl: user.avatarUrl,
            bio: user.bio,
            bannerUrl: user.bannerUrl,
            sellerProfile: user.sellerProfile,
            createdAt: user.createdAt || new Date().toISOString(),
            status: user.status || "active",
        };
    }

    /**
     * Submit sign in request to backend endpoint /api/v1/auth/signin.
     */
    async signIn(credentials: SignInCredentials): Promise<AuthResponse> {
        try {
            const response = await apiClient.post<AuthResponse>("/api/v1/auth/signin", credentials);
            const token = response?.token || response?.tokens?.accessToken;
            const refreshToken = response?.refreshToken || response?.tokens?.refreshToken;

            if (!response || !token || !response.user) {
                throw new AuthenticationError(
                    "The authentication server returned an incomplete response. Missing authentication token or user identity.",
                    { code: "INVALID_SERVER_RESPONSE" }
                );
            }

            const normalizedUser = this.normalizeUser(response.user);
            const authResponse: AuthResponse = {
                ...response,
                token,
                refreshToken,
                user: normalizedUser,
            };

            this.saveSession(token, normalizedUser, credentials.rememberMe, refreshToken);
            return authResponse;
        } catch (error: unknown) {
            return this.handleAuthError(error, "signing in");
        }
    }

    /**
     * Submit registration request to backend endpoint /api/v1/auth/signup.
     */
    async signUp(credentials: SignUpCredentials): Promise<AuthResponse> {
        try {
            const payload = {
                name: credentials.name,
                email: credentials.email,
                password: credentials.password,
                role: credentials.role,
            };

            const response = await apiClient.post<AuthResponse>("/api/v1/auth/signup", payload);
            const token = response?.token || response?.tokens?.accessToken;
            const refreshToken = response?.refreshToken || response?.tokens?.refreshToken;

            if (!response || !token || !response.user) {
                throw new AuthenticationError(
                    "The registration server returned an incomplete response. Missing authentication token or user identity.",
                    { code: "INVALID_SERVER_RESPONSE" }
                );
            }

            const normalizedUser = this.normalizeUser(response.user);
            const authResponse: AuthResponse = {
                ...response,
                token,
                refreshToken,
                user: normalizedUser,
            };

            this.saveSession(token, normalizedUser, false, refreshToken);
            return authResponse;
        } catch (error: unknown) {
            return this.handleAuthError(error, "registering");
        }
    }

    /**
     * Fetch authenticated user identity from backend endpoint /api/v1/auth/me.
     */
    async getCurrentUser(options?: { signal?: AbortSignal }): Promise<User> {
        const response = await apiClient.get<User | { data: User }>("/api/v1/auth/me", {
            signal: options?.signal,
        });
        const rawUser: User = (response && "data" in response && response.data) ? response.data : (response as User);
        const user = this.normalizeUser(rawUser);
        const storage = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
        storage.setItem(USER_KEY, JSON.stringify(user));
        return user;
    }

    /**
     * Switch active store context without re-authenticating.
     */
    async switchStore(payload: {
        targetSellerId?: string | null;
        mode?: "personal" | "store";
    }): Promise<User> {
        const response = await apiClient.post<{
            user?: User;
            data?: { user?: User; tokens?: { accessToken?: string; refreshToken?: string } };
            token?: string;
            refreshToken?: string;
            tokens?: { accessToken?: string; refreshToken?: string };
        }>("/api/v1/auth/switch-store", payload);

        const rawUser = response?.user || response?.data?.user;
        const newToken =
            response?.token ||
            response?.tokens?.accessToken ||
            response?.data?.tokens?.accessToken;
        const newRefreshToken =
            response?.refreshToken ||
            response?.tokens?.refreshToken ||
            response?.data?.tokens?.refreshToken ||
            this.getStoredRefreshToken() ||
            undefined;

        if (!rawUser || !newToken) {
            throw new Error("Unable to switch store workspace right now. Please try again.");
        }

        const normalizedUser = this.normalizeUser(rawUser);
        const isRemembered = Boolean(
            localStorage.getItem(TOKEN_KEY) || localStorage.getItem(REFRESH_TOKEN_KEY)
        );
        this.saveSession(newToken, normalizedUser, isRemembered, newRefreshToken);

        if (typeof window !== "undefined") {
            window.dispatchEvent(
                new CustomEvent("auth:token-refreshed", {
                    detail: { token: newToken, user: normalizedUser },
                })
            );
        }

        return normalizedUser;
    }

    /**
     * Verify a store invitation link token.
     */
    async verifyInvitationToken(token: string): Promise<InvitationVerificationDetails> {
        const response = await apiClient.get<
            InvitationVerificationDetails | { data: InvitationVerificationDetails }
        >(`/api/v1/auth/invitations/verify?token=${encodeURIComponent(token)}`);
        if (response && typeof response === "object" && "data" in response && response.data) {
            return response.data;
        }
        return response as InvitationVerificationDetails;
    }

    /**
     * Accept a store invitation via email token.
     */
    async acceptInvitationByToken(payload: {
        token: string;
        password?: string;
        name?: string;
    }): Promise<AcceptInvitationResult> {
        const response = await apiClient.post<{
            data?: AcceptInvitationResult;
            user?: User;
            token?: string;
            refreshToken?: string;
            tokens?: { accessToken?: string; refreshToken?: string };
        }>("/api/v1/auth/invitations/accept-token", payload);

        const resultData: AcceptInvitationResult = response?.data || {
            accepted: true,
            autoSignedIn: Boolean(response?.token || response?.tokens?.accessToken),
            hasMainAccount: false,
            email: "",
            storeTitle: "Seller Store",
        };

        const newToken = response?.token || response?.tokens?.accessToken;
        const newRefreshToken = response?.refreshToken || response?.tokens?.refreshToken;
        const rawUser = response?.user || resultData.user;

        if (newToken && rawUser) {
            const normalizedUser = this.normalizeUser(rawUser);
            this.saveSession(newToken, normalizedUser, true, newRefreshToken);
            if (typeof window !== "undefined") {
                window.dispatchEvent(
                    new CustomEvent("auth:token-refreshed", {
                        detail: { token: newToken, user: normalizedUser },
                    })
                );
            }
            return {
                ...resultData,
                autoSignedIn: true,
                user: normalizedUser,
                token: newToken,
                refreshToken: newRefreshToken,
            };
        }

        return resultData;
    }

    /**
     * Accept or decline an in-app pending store invitation.
     */
    async respondToInvitation(
        memberId: string,
        action: "accept" | "decline"
    ): Promise<{
        action: "accept" | "decline";
        acceptedStoreSellerId?: string;
        storeTitle?: string;
        user: User;
    }> {
        const response = await apiClient.post<{
            data?: {
                action: "accept" | "decline";
                acceptedStoreSellerId?: string;
                storeTitle?: string;
                user?: User;
            };
            user?: User;
        }>(`/api/v1/auth/invitations/${encodeURIComponent(memberId)}/respond`, { action });

        const rawUser = response?.user || response?.data?.user;
        const normalizedUser = rawUser
            ? this.normalizeUser(rawUser)
            : await this.getCurrentUser();

        const storage = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
        storage.setItem(USER_KEY, JSON.stringify(normalizedUser));
        const activeToken = this.getStoredToken();
        if (typeof window !== "undefined" && activeToken) {
            window.dispatchEvent(
                new CustomEvent("auth:token-refreshed", {
                    detail: { token: activeToken, user: normalizedUser },
                })
            );
        }

        return {
            action: response?.data?.action || action,
            acceptedStoreSellerId: response?.data?.acceptedStoreSellerId,
            storeTitle: response?.data?.storeTitle,
            user: normalizedUser,
        };
    }

    /**
     * Shared error parser for auth endpoints.
     */
    private handleAuthError(error: unknown, action: string): never {
        if (error instanceof TimeoutError) {
            throw new AuthenticationError(
                action === "signing in"
                    ? "Unable to sign in right now. Please try again later."
                    : "The server took too long to respond. Please check your network connection and try again.",
                { code: "TIMEOUT", cause: error }
            );
        }

        if (error instanceof NetworkError) {
            throw new AuthenticationError(
                action === "signing in"
                    ? "Unable to sign in right now. Please try again later."
                    : "Unable to connect to the server. Please check your internet connection and try again.",
                { code: "NO_RESPONSE", cause: error }
            );
        }

        if (error instanceof ApiError) {
            let message = `Authentication request failed while ${action}.`;
            let code = "AUTH_FAILED";
            let fieldErrors: Record<string, string[]> | undefined;

            if (error.data && typeof error.data === "object") {
                const data = error.data as {
                    message?: string;
                    error?: string;
                    fieldErrors?: Record<string, string[]>;
                };
                if (data.message) {
                    message = data.message;
                } else if (data.error) {
                    message = data.error;
                }

                if (data.fieldErrors) {
                    fieldErrors = data.fieldErrors;
                }
            } else if (typeof error.data === "string" && error.data.trim()) {
                message = error.data;
            }

            if (error.status === 400) {
                code = "VALIDATION_ERROR";
                message = message || "Invalid credentials format.";
            } else if (error.status === 401) {
                code = "INVALID_CREDENTIALS";
                message = "Incorrect email or password. Please check your credentials and try again.";
            } else if (error.status === 403) {
                code = "ACCESS_FORBIDDEN";
                message = message || "Access denied. Your account may be locked or pending verification.";
            } else if (error.status === 409) {
                code = "USER_EXISTS";
                message = message || "An account with this email address already exists.";
            } else if (error.status === 429) {
                code = "RATE_LIMITED";
                message = message || "Too many attempts. Please wait a few moments before trying again.";
            } else if (error.status >= 500) {
                code = "SERVER_ERROR";
                message = action === "signing in"
                    ? "Unable to sign in right now. Please try again later."
                    : "Unable to complete registration right now. Please try again later.";
            }

            throw new AuthenticationError(message, {
                code,
                status: error.status,
                fieldErrors,
                cause: error,
            });
        }

        if (error instanceof AuthenticationError) {
            throw error;
        }

        if (error instanceof Error) {
            throw new AuthenticationError(error.message, {
                code: "UNEXPECTED_ERROR",
                cause: error,
            });
        }

        throw new AuthenticationError(
            `An unexpected error occurred while communicating with the authentication service.`,
            { code: "UNKNOWN_ERROR", cause: error }
        );
    }

    /**
     * Terminate user session and remove tokens from storage.
     */
    signOut(): void {
        const refreshToken = this.getStoredRefreshToken();
        apiClient.post("/api/v1/auth/signout", refreshToken ? { refreshToken } : {}).catch(() => {});
        this.clearSession();
        if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("auth:signout"));
        }
    }

    /**
     * Save session tokens and user data.
     */
    saveSession(token: string, user: User, rememberMe = false, refreshToken?: string): void {
        if (typeof window === "undefined") return;
        try {
            const storage = rememberMe ? localStorage : sessionStorage;
            this.clearSession();
            storage.setItem(TOKEN_KEY, token);
            storage.setItem(USER_KEY, JSON.stringify(user));
            if (refreshToken) {
                storage.setItem(REFRESH_TOKEN_KEY, refreshToken);
            }
            this.updateLastActivity();
        } catch {
            // Storage access issues
        }
    }

    /**
     * Clear session tokens from both storages.
     */
    clearSession(): void {
        if (typeof window === "undefined") return;
        try {
            localStorage.removeItem(TOKEN_KEY);
            localStorage.removeItem(USER_KEY);
            localStorage.removeItem(REFRESH_TOKEN_KEY);
            localStorage.removeItem(LAST_ACTIVITY_KEY);
            sessionStorage.removeItem(TOKEN_KEY);
            sessionStorage.removeItem(USER_KEY);
            sessionStorage.removeItem(REFRESH_TOKEN_KEY);
            sessionStorage.removeItem(LAST_ACTIVITY_KEY);
        } catch {
            // Storage access issues
        }
    }

    /**
     * Retrieve last recorded activity timestamp (ms) across browser/PC restarts.
     */
    getLastActivity(): number | null {
        if (typeof window === "undefined") return null;
        try {
            const raw = localStorage.getItem(LAST_ACTIVITY_KEY) || sessionStorage.getItem(LAST_ACTIVITY_KEY);
            if (!raw) return null;
            const parsed = Number(raw);
            return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
        } catch {
            return null;
        }
    }

    /**
     * Persist last user activity timestamp (ms) in storage.
     */
    updateLastActivity(timestamp: number = Date.now()): void {
        if (typeof window === "undefined") return;
        try {
            const isLocal = Boolean(localStorage.getItem(TOKEN_KEY) || localStorage.getItem(REFRESH_TOKEN_KEY));
            const storage = isLocal ? localStorage : sessionStorage;
            storage.setItem(LAST_ACTIVITY_KEY, String(timestamp));
        } catch {
            // Ignore storage write errors
        }
    }

    /**
     * Retrieve current stored token if available.
     */
    getStoredToken(): string | null {
        if (typeof window === "undefined") return null;
        try {
            return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
        } catch {
            return null;
        }
    }

    /**
     * Retrieve current stored refresh token if available.
     */
    getStoredRefreshToken(): string | null {
        if (typeof window === "undefined") return null;
        try {
            return localStorage.getItem(REFRESH_TOKEN_KEY) || sessionStorage.getItem(REFRESH_TOKEN_KEY);
        } catch {
            return null;
        }
    }

    private refreshPromise: Promise<AuthResponse | null> | null = null;

    /**
     * Refresh the active session using the stored refresh token.
     */
    async refreshSession(options?: { signal?: AbortSignal }): Promise<AuthResponse | null> {
        if (this.refreshPromise) {
            return this.refreshPromise;
        }

        const refreshToken = this.getStoredRefreshToken();
        if (!refreshToken) {
            return null;
        }

        this.refreshPromise = (async () => {
            try {
                const response = await apiClient.post<AuthResponse>(
                    "/api/v1/auth/refresh",
                    { refreshToken },
                    { signal: options?.signal }
                );

                const token = response?.token || response?.tokens?.accessToken;
                if (token && response?.user) {
                    const normalizedUser = this.normalizeUser(response.user);
                    const isRemembered = Boolean(
                        localStorage.getItem(TOKEN_KEY) || localStorage.getItem(REFRESH_TOKEN_KEY)
                    );
                    const newRefreshToken = response.refreshToken || response?.tokens?.refreshToken || refreshToken;
                    this.saveSession(
                        token,
                        normalizedUser,
                        isRemembered,
                        newRefreshToken
                    );
                    if (typeof window !== "undefined") {
                        window.dispatchEvent(
                            new CustomEvent("auth:token-refreshed", {
                                detail: { token, user: normalizedUser },
                            })
                        );
                    }
                    return {
                        ...response,
                        token,
                        refreshToken: newRefreshToken,
                        user: normalizedUser,
                    };
                }
                return null;
            } catch (error: unknown) {
                if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
                    this.clearSession();
                    if (typeof window !== "undefined") {
                        window.dispatchEvent(new CustomEvent("auth:unauthorized"));
                    }
                }
                return null;
            } finally {
                this.refreshPromise = null;
            }
        })();

        return this.refreshPromise;
    }

    /**
     * Retrieve current stored user profile if available.
     */
    getStoredUser(): User | null {
        if (typeof window === "undefined") return null;
        try {
            const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw) as User;
            return {
                ...parsed,
                url: typeof parsed.url === "string" ? parsed.url : "",
            };
        } catch {
            return null;
        }
    }

    /**
     * Upgrades the authenticated buyer account to a seller/creator account.
     */
    async becomeSeller(): Promise<User> {
        const response = await apiClient.post<
            User | { data: User; user?: User; token?: string; refreshToken?: string; tokens?: { accessToken?: string; refreshToken?: string } }
        >("/api/v1/auth/become-seller", {});

        const rawUser: User = (response && "data" in response && response.data)
            ? response.data
            : (response as User);
        const user = this.normalizeUser(rawUser);

        const isRemembered = Boolean(localStorage.getItem(TOKEN_KEY) || localStorage.getItem(REFRESH_TOKEN_KEY));
        const newToken =
            (response && typeof response === "object" && "token" in response && response.token) ||
            (response && typeof response === "object" && "tokens" in response && response.tokens?.accessToken) ||
            this.getStoredToken();
        const newRefreshToken =
            (response && typeof response === "object" && "refreshToken" in response && response.refreshToken) ||
            (response && typeof response === "object" && "tokens" in response && response.tokens?.refreshToken) ||
            this.getStoredRefreshToken() ||
            undefined;

        if (newToken) {
            this.saveSession(newToken, user, isRemembered, newRefreshToken);
            if (typeof window !== "undefined") {
                window.dispatchEvent(
                    new CustomEvent("auth:token-refreshed", {
                        detail: { token: newToken, user },
                    })
                );
            }
        } else {
            const storage = isRemembered ? localStorage : sessionStorage;
            storage.setItem(USER_KEY, JSON.stringify(user));
        }

        return user;
    }
}

export const authService = new AuthService();
export default authService;
