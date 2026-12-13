// src/features/website/components/landing/BottomBanner.tsx
import React, { Suspense, lazy } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  bottomBannerService,
  isBottomBannerActiveNow,
  type BottomBannerConfig,
} from "@/services/v1/bottomBannerService.ts";

// Lazy-loaded so the banner UI chunk is never loaded on start unless enabled by Admin
const LazyBottomBannerContent = lazy(
  () => import("./BottomBannerContent.tsx"),
);

const BOTTOM_BANNER_QUERY_KEY = ["bottom-banner", "public"] as const;

export const BottomBanner: React.FC = () => {
  const { data: config, isLoading, isError } = useQuery<BottomBannerConfig | null>({
    queryKey: BOTTOM_BANNER_QUERY_KEY,
    queryFn: ({ signal }) => bottomBannerService.getBottomBanner(signal),
    staleTime: 1000 * 5,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    retry: false,
  });

  // Never render on initial load, on error, when disabled, or outside active schedule
  if (isLoading || isError || !isBottomBannerActiveNow(config)) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <LazyBottomBannerContent config={config!} />
    </Suspense>
  );
};

export default BottomBanner;
