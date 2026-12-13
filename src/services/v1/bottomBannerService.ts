// src/services/v1/bottomBannerService.ts
import { apiClient } from "../api.ts";

export interface BottomBannerFreeAsset {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  thumbnailUrl: string | null;
  categoryName: string;
  originalPrice: number;
}

export interface BottomBannerConfig {
  enabled: boolean;
  startsAt: string | null;
  endsAt: string | null;
  badgeText: string;
  title: string;
  subtitle: string;
  primaryCtaLabel: string;
  primaryCtaUrl: string;
  showSecondaryCta: boolean;
  secondaryCtaLabel: string;
  secondaryCtaUrl: string;
  highlights: string[];
  freeAssetIds: string[];
  freeAssets: BottomBannerFreeAsset[];
  isCurrentlyActive?: boolean;
}

interface BottomBannerEnvelope {
  success?: boolean;
  data?: BottomBannerConfig;
}

export function isSafeBannerHref(url?: string | null): boolean {
  if (!url || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isBottomBannerActiveNow(
  config: BottomBannerConfig | null | undefined,
  nowMs = Date.now(),
): boolean {
  if (!config || !config.enabled) return false;
  if (config.startsAt) {
    const startMs = Date.parse(config.startsAt);
    if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  }
  if (config.endsAt) {
    const endMs = Date.parse(config.endsAt);
    if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  }
  return true;
}

export const bottomBannerService = {
  async getBottomBanner(signal?: AbortSignal): Promise<BottomBannerConfig | null> {
    try {
      const res = await apiClient.get<BottomBannerEnvelope | BottomBannerConfig>(
        "/api/v1/organizations/bottom-banner",
        { signal },
      );
      if (res && typeof res === "object" && "data" in res && res.data) {
        return res.data;
      }
      if (res && typeof res === "object" && "enabled" in res) {
        return res;
      }
      return null;
    } catch {
      return null;
    }
  },
};

export default bottomBannerService;
