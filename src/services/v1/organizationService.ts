import { apiClient, ApiError } from "../api.ts";
import { isSafeIconUrl } from "../../utils/sanitize.ts";
import { queryClient } from "@/services/queryClient.ts";

export interface SystemSettings {
  sessionIdleTimeoutMinutes: number;
  accessTokenTtlMinutes: number;
  refreshTokenTtlDays: number;
  rememberMeTtlDays: number;
  maxLoginAttempts: number;
  lockoutDurationMinutes: number;
  passwordMinLength: number;
  requireSpecialChar: boolean;
  allowUserRegistration: boolean;
  requireEmailVerification: boolean;
  maintenanceMode: boolean;
}

export const defaultSystemSettings: SystemSettings = {
  sessionIdleTimeoutMinutes: 30,
  accessTokenTtlMinutes: 15,
  refreshTokenTtlDays: 7,
  rememberMeTtlDays: 30,
  maxLoginAttempts: 5,
  lockoutDurationMinutes: 15,
  passwordMinLength: 8,
  requireSpecialChar: false,
  allowUserRegistration: true,
  requireEmailVerification: false,
  maintenanceMode: false,
};

export type SocialPlatformKey =
  | "facebook"
  | "instagram"
  | "youtube"
  | "linkedin"
  | "twitter"
  | "github";

export interface SocialLinkConfig {
  enabled: boolean;
  url: string;
}

export type SocialLinksConfig = Record<SocialPlatformKey, SocialLinkConfig>;

export const SOCIAL_PLATFORM_KEYS: SocialPlatformKey[] = [
  "facebook",
  "instagram",
  "youtube",
  "linkedin",
  "twitter",
  "github",
];

export const defaultSocialLinks: SocialLinksConfig = {
  facebook: { enabled: true, url: "https://facebook.com" },
  instagram: { enabled: true, url: "https://instagram.com" },
  youtube: { enabled: true, url: "https://youtube.com" },
  linkedin: { enabled: true, url: "https://linkedin.com" },
  twitter: { enabled: true, url: "https://x.com" },
  github: { enabled: true, url: "https://github.com" },
};

function sanitizeSocialUrl(url: string, fallback: string): string {
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return trimmed;
    }
  } catch {
    // Fall back to default platform URL
  }
  return fallback;
}

export function normalizeSocialLinks(raw: unknown): SocialLinksConfig {
  const source =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  const result = {} as SocialLinksConfig;
  for (const key of SOCIAL_PLATFORM_KEYS) {
    const def = defaultSocialLinks[key];
    const entry = source[key];
    if (typeof entry === "string") {
      const trimmed = entry.trim();
      result[key] = {
        enabled: trimmed.length > 0,
        url: sanitizeSocialUrl(trimmed, def.url),
      };
    } else if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const obj = entry as Record<string, unknown>;
      const rawUrl = typeof obj.url === "string" ? obj.url : "";
      result[key] = {
        enabled: typeof obj.enabled === "boolean" ? obj.enabled : def.enabled,
        url: sanitizeSocialUrl(rawUrl, def.url),
      };
    } else {
      result[key] = { ...def };
    }
  }
  return result;
}

export interface OrganizationInfo {
  name: string;
  shortName: string;
  title: string;
  tagline: string;
  description: string;
  address: string;
  website: string;
  supportEmail: string;
  defaultCurrency: string;
  currencySymbol: string;
  feePercentage: number;
  minPayout: number;
  logoUrl?: string;
  logoDarkUrl?: string;
  faviconUrl?: string;
  socialLinks: SocialLinksConfig;
  systemSettings: SystemSettings;
}

export interface BackendOrganizationPayload {
  id?: number;
  organization_name?: string;
  legal_name?: string;
  tagline?: string | null;
  description?: string | null;
  logo_url?: string | null;
  logo_dark_url?: string | null;
  favicon_url?: string | null;
  cover_banner_url?: string | null;
  support_email?: string;
  contact_email?: string | null;
  support_phone?: string | null;
  support_url?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
  tax_id?: string | null;
  default_currency?: string;
  currency?: {
    code: string;
    name: string;
    symbol: string;
  } | null;
  currency_name?: string | null;
  currency_symbol?: string | null;
  platform_fee_percent?: string | number;
  payout_minimum?: string | number;
  social_links?: Record<string, unknown> | null;
  system_settings?: Partial<SystemSettings> | null;
  metadata?: {
    links?: {
      website?: string;
    };
    system_settings?: Partial<SystemSettings> | null;
  } | null;
}

export class OrganizationServiceError extends ApiError {}

export const defaultOrganization: OrganizationInfo = {
  name: "AssetDrop",
  shortName: "AssetDrop",
  title: "AssetDrop",
  tagline: "System Status & Observability Dashboard",
  description: "Enterprise-grade digital assets marketplace and license distribution REST API platform.",
  address: "Ring Road, Lahore, Punjab 000000, Pakistan",
  website: "https://selldigitalassets.com",
  supportEmail: "support@selldigitalassets.com",
  defaultCurrency: "PKR",
  currencySymbol: "₨",
  feePercentage: 5.0,
  minPayout: 25000.0,
  logoUrl: "/logo.png",
  logoDarkUrl: "/logo-dark.png",
  faviconUrl: "/favicon.ico",
  socialLinks: defaultSocialLinks,
  systemSettings: defaultSystemSettings,
};

export const STORAGE_KEY_ORGANIZATION_TITLE = "organization_title";
export const STORAGE_KEY_ORGANIZATION_FAVICON = "organization_favicon";
export const STORAGE_KEY_ORGANIZATION_DATA = "organization_data";

let cachedOrganization: OrganizationInfo | null = null;

export function updateDocumentTitle(title?: string | null): void {
  if (typeof document === "undefined") return;
  const orgTitle = title?.trim() || defaultOrganization.title;
  document.title = `${orgTitle} | Marketplace`;
}

export function updateFavicon(faviconUrl?: string | null): void {
  if (typeof document === "undefined" || !faviconUrl) return;
  if (!isSafeIconUrl(faviconUrl)) return;
  let link = document.querySelector<HTMLLinkElement>("link[rel*='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.href = faviconUrl;
}

export function applyOrganizationMetadata(info: OrganizationInfo | null): void {
  if (!info) return;
  const title = info.title || info.shortName || info.name || defaultOrganization.title;
  updateDocumentTitle(title);
  try {
    localStorage.setItem(STORAGE_KEY_ORGANIZATION_TITLE, title);
    if (info.faviconUrl) {
      localStorage.setItem(STORAGE_KEY_ORGANIZATION_FAVICON, info.faviconUrl);
      updateFavicon(info.faviconUrl);
    }
    localStorage.setItem(STORAGE_KEY_ORGANIZATION_DATA, JSON.stringify(info));
  } catch {
    // Ignore storage quota errors
  }
}

export interface OrganizationEnvelope {
  success?: boolean;
  data: BackendOrganizationPayload;
}

function isOrganizationEnvelope(res: unknown): res is OrganizationEnvelope {
  return typeof res === "object" && res !== null && "data" in res && Boolean((res as { data?: unknown }).data);
}

function mapBackendToOrganizationInfo(input: unknown): OrganizationInfo {
  const b: BackendOrganizationPayload = isOrganizationEnvelope(input)
    ? input.data
    : (input as BackendOrganizationPayload) || {};

  const isPlaceholder = (val?: string | null) =>
    !val || val.trim().toLowerCase() === "assetdrop";

  // Determine effective organization name:
  // If legal_name is customized and organization_name is still the default placeholder, prioritize legal_name.
  // If organization_name is customized, use organization_name.
  let effectiveName = b.organization_name || b.legal_name || defaultOrganization.name;
  if (isPlaceholder(b.organization_name) && b.legal_name && !isPlaceholder(b.legal_name)) {
    effectiveName = b.legal_name;
  } else if (!b.organization_name && b.legal_name) {
    effectiveName = b.legal_name;
  }

  const legalName = b.legal_name || effectiveName;
  const shortName = (!isPlaceholder(b.organization_name) ? b.organization_name : null) || b.legal_name || defaultOrganization.shortName;
  const orgTitle = effectiveName;

  const addressParts = [b.address_line1, b.city, b.state, b.country].filter(Boolean);
  const address = addressParts.join(", ") || b.address_line1 || "";
  const website = b.metadata?.links?.website || b.support_url || "";
  const defaultCurrency = b.default_currency || "PKR";
  const currencySymbol = b.currency?.symbol || b.currency_symbol || (defaultCurrency === "USD" ? "$" : "₨");

  return {
    name: legalName,
    shortName: shortName,
    title: orgTitle,
    tagline: b.tagline || defaultOrganization.tagline,
    description: b.description || defaultOrganization.description,
    address: address || defaultOrganization.address,
    website: website || defaultOrganization.website,
    supportEmail: b.support_email || b.contact_email || defaultOrganization.supportEmail,
    defaultCurrency,
    currencySymbol,
    feePercentage: Number(b.platform_fee_percent) || defaultOrganization.feePercentage,
    minPayout: Number(b.payout_minimum) || defaultOrganization.minPayout,
    logoUrl: b.logo_url || defaultOrganization.logoUrl,
    logoDarkUrl: b.logo_dark_url || defaultOrganization.logoDarkUrl,
    faviconUrl: b.favicon_url || defaultOrganization.faviconUrl,
    socialLinks: normalizeSocialLinks(b.social_links),
    systemSettings: (() => {
      const rawSystem: Partial<SystemSettings> =
        (b.system_settings && typeof b.system_settings === "object" ? b.system_settings : null) ||
        (b.metadata?.system_settings && typeof b.metadata.system_settings === "object"
          ? b.metadata.system_settings
          : null) ||
        {};

      return {
        sessionIdleTimeoutMinutes: Number(rawSystem.sessionIdleTimeoutMinutes) || defaultSystemSettings.sessionIdleTimeoutMinutes,
        accessTokenTtlMinutes: Number(rawSystem.accessTokenTtlMinutes) || defaultSystemSettings.accessTokenTtlMinutes,
        refreshTokenTtlDays: Number(rawSystem.refreshTokenTtlDays) || defaultSystemSettings.refreshTokenTtlDays,
        rememberMeTtlDays: Number(rawSystem.rememberMeTtlDays) || defaultSystemSettings.rememberMeTtlDays,
        maxLoginAttempts: Number(rawSystem.maxLoginAttempts) || defaultSystemSettings.maxLoginAttempts,
        lockoutDurationMinutes: Number(rawSystem.lockoutDurationMinutes) || defaultSystemSettings.lockoutDurationMinutes,
        passwordMinLength: Number(rawSystem.passwordMinLength) || defaultSystemSettings.passwordMinLength,
        requireSpecialChar: Boolean(rawSystem.requireSpecialChar ?? defaultSystemSettings.requireSpecialChar),
        allowUserRegistration: Boolean(rawSystem.allowUserRegistration ?? defaultSystemSettings.allowUserRegistration),
        requireEmailVerification: Boolean(rawSystem.requireEmailVerification ?? defaultSystemSettings.requireEmailVerification),
        maintenanceMode: Boolean(rawSystem.maintenanceMode ?? defaultSystemSettings.maintenanceMode),
      };
    })(),
  };
}

export const organizationService = {
  /**
   * Fast bootstrap called at application launch (main.tsx).
   * Reads from localStorage cache if available for instant 0ms title paint, then silently syncs with PostgreSQL.
   */
  initOrganizationBootstrap(): void {
    if (typeof window === "undefined") return;

    try {
      const cachedTitle = localStorage.getItem(STORAGE_KEY_ORGANIZATION_TITLE);
      if (cachedTitle) {
        updateDocumentTitle(cachedTitle);
      }
      const cachedFavicon = localStorage.getItem(STORAGE_KEY_ORGANIZATION_FAVICON);
      if (cachedFavicon) {
        updateFavicon(cachedFavicon);
      }
      const cachedData = localStorage.getItem(STORAGE_KEY_ORGANIZATION_DATA);
      if (cachedData) {
        const parsed = JSON.parse(cachedData) as OrganizationInfo;
        cachedOrganization = {
          ...parsed,
          socialLinks: normalizeSocialLinks(parsed.socialLinks),
        };
      }
    } catch {
      // Ignore storage parse errors
    }

    // Silent background SWR sync with PostgreSQL database
    this.getOrganization({ silent: true })
      .then((org) => {
        if (org) {
          queryClient.setQueryData(["organization", "singleton"], org);
        }
      })
      .catch(() => {
        // Handled silently
      });
  },

  /**
   * Returns current in-memory cached organization details if already fetched.
   */
  getCachedOrganization(): OrganizationInfo | null {
    if (cachedOrganization) return cachedOrganization;
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(STORAGE_KEY_ORGANIZATION_DATA);
        if (stored) {
          const parsed = JSON.parse(stored) as OrganizationInfo;
          cachedOrganization = {
            ...parsed,
            socialLinks: normalizeSocialLinks(parsed.socialLinks),
          };
          return cachedOrganization;
        }
      } catch {
        // Ignore parsing errors
      }
    }
    return null;
  },

  /**
   * Sets or updates in-memory cached organization data.
   */
  setCachedOrganization(info: OrganizationInfo | null): void {
    cachedOrganization = info;
    if (info) {
      applyOrganizationMetadata(info);
      queryClient.setQueryData(["organization", "singleton"], info);
    }
  },

  /**
   * Clears the in-memory cache.
   */
  clearCache(): void {
    cachedOrganization = null;
  },

  /**
   * Fetches real organization metadata directly from the backend server.
   */
  async getOrganization(options?: {
    silent?: boolean;
    signal?: AbortSignal;
  }): Promise<OrganizationInfo> {
    try {
      const raw = await apiClient.get<OrganizationEnvelope | BackendOrganizationPayload>(
        "/api/v1/organizations",
        {
          signal: options?.signal,
        },
      );

      const mapped = mapBackendToOrganizationInfo(raw);
      cachedOrganization = mapped;
      applyOrganizationMetadata(mapped);
      queryClient.setQueryData(["organization", "singleton"], mapped);
      return mapped;
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        throw err;
      }
      if (cachedOrganization) return cachedOrganization;
      return defaultOrganization;
    }
  },

  /**
   * Retrieves active system settings (session idle timeout, token limits, etc.)
   */
  getSystemSettings(): SystemSettings {
    const org = this.getCachedOrganization();
    return org?.systemSettings || defaultSystemSettings;
  },
};

export default organizationService;

