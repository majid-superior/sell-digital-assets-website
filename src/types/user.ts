// src/types/user.ts
export type UserRole =
  | "GUEST"
  | "BUYER"
  | "SELLER"
  | "ADMIN"
  | "MANAGER"
  | "USER"
  | "STORE_MANAGER"
  | "CONTENT_UPLOADER"
  | "ANALYST"
  | "buyer"
  | "seller"
  | "admin"
  | "guest"
  | "customer"
  | "manager"
  | "user"
  | "store_manager"
  | "content_uploader"
  | "analyst";

export interface SellerProfile {
  storeName: string;
  headline: string;
  bio: string;
  avatarUrl: string;
  bannerUrl?: string;
  verified: boolean;
  totalSales: number;
  rating: number;
  joinedDate: string;
}

export interface AvailableStoreWorkspace {
  sellerId: string;
  memberId: string | null;
  storeTitle: string;
  storeUrl: string;
  sellerName: string;
  isOwner: boolean;
  role: string;
  roleName: string;
  roleId: number;
  permissions: string[];
}

export interface PendingStoreInvite {
  memberId: string;
  sellerId: string;
  storeTitle: string;
  storeUrl: string;
  sellerName: string;
  role: string;
  roleName: string;
  invitedAt: string;
}

export interface InvitationVerificationDetails {
  memberId: string;
  sellerId: string;
  email: string;
  name: string;
  storeTitle: string;
  storeUrl: string;
  sellerName: string;
  role: string;
  roleName: string;
  status: string;
  hasMainAccount: boolean;
  requiresPassword: boolean;
}

export interface AcceptInvitationResult {
  accepted: boolean;
  autoSignedIn: boolean;
  hasMainAccount: boolean;
  email: string;
  storeTitle: string;
  user?: User;
  token?: string;
  refreshToken?: string;
}

export interface User {
  id: string;
  url: string; // Starts as "" (empty string); set by seller to e.g. "seller01", "seller02"
  email: string;
  displayName: string;
  name?: string;
  role: UserRole;
  roles?: string[];
  role_id?: number;
  account_type?: "user" | "seller_member";
  seller_id?: string | null;
  parent_seller_id?: string | null;
  storefront_id?: string | null;
  store_title?: string | null;
  has_main_account?: boolean;
  principal_user_id?: string | null;
  main_account_role?: string | null;
  active_store_id?: string | null;
  available_stores?: AvailableStoreWorkspace[];
  pending_invites?: PendingStoreInvite[];
  allowed_permissions?: string[];
  permissions?: string[];
  avatarUrl?: string;
  bio?: string;
  bannerUrl?: string;
  sellerProfile?: SellerProfile;
  createdAt: string;
  status?: string;
}

export interface AuthSession {
  user: User;
  accessToken: string;
}

export interface StoreTeamRole {
  id: number;
  name: string;
  slug: string;
  scope: string;
  description: string;
  allow_public_signup?: boolean;
  is_active?: boolean;
  is_system?: boolean;
  created_at?: string;
}

export interface PermissionItem {
  id: number;
  name: string;
  module: string;
  action: string;
  description: string;
  scope: string;
}

export interface StoreRolePermissions {
  roleId: number;
  roleName: string;
  roleSlug: string;
  description: string;
  isCustomized: boolean;
  is_active?: boolean;
  permissions: string[];
}

export interface CreateRolePayload {
  name: string;
  description?: string;
  permissions?: string[];
  reactivateIfExists?: boolean;
}

export interface UpdateRoleStatusPayload {
  is_active: boolean;
}

export interface RoleMatrixUpdate {
  roleId: number;
  permissions: string[];
}

export interface StoreTeamMember {
  id: string;
  name: string;
  display_name?: string;
  email: string;
  role: string;
  role_id: number;
  role_name?: string;
  role_scope?: string;
  seller_id?: string;
  parent_seller_id: string;
  storefront_id?: string | null;
  store_url?: string | null;
  store_title?: string | null;
  status: "active" | "suspended" | "pending" | "deactive";
  invite_sent?: boolean;
  delivery_mode?: "smtp" | "in_app_only";
  invite_url?: string;
  invited_at?: string | null;
  accepted_at?: string | null;
  allowed_permissions?: string[];
  permissions?: string[];
  created_at: string;
  updated_at?: string;
}
