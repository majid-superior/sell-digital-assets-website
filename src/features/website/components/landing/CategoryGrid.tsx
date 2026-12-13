// src/features/website/components/landing/CategoryGrid.tsx
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Icons } from "@/lib/icons/index.ts";
import { Skeleton } from "@/components/ui/index.ts";
import { useCategories } from "@/hooks/useCategories.ts";
import { categoryService } from "@/services/v1/categoryService.ts";
import { resolveMediaUrl } from "@/utils/media.ts";
import type { CategoryNode } from "@/types/category.ts";

const MAX_DISPLAY_CATEGORIES = 12;

function countActiveCategories(nodes: CategoryNode[]): number {
  let count = 0;
  for (const node of nodes) {
    count += 1;
    if (Array.isArray(node.children) && node.children.length > 0) {
      count += countActiveCategories(node.children);
    }
  }
  return count;
}

function getCategoryCoverUrl(
  category: CategoryNode,
  localImagesBySlug: Map<string, string>,
): string {
  const meta = category.metadata;
  if (meta && typeof meta === "object") {
    const raw =
      (typeof meta.imageUrl === "string" && meta.imageUrl) ||
      (typeof meta.thumbnailUrl === "string" && meta.thumbnailUrl) ||
      (typeof meta.coverImageUrl === "string" && meta.coverImageUrl) ||
      "";
    const resolved = resolveMediaUrl(raw);
    if (resolved) return resolved;
  }

  return localImagesBySlug.get(category.slug) ?? "";
}

const CategoryCoverPlaceholder: React.FC<{ name: string }> = ({ name }) => {
  const initials = name
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 0 && !["and", "or", "the", "of"].includes(word.toLowerCase()))
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div
      className="w-full h-full relative flex items-center justify-center bg-surface-container-high overflow-hidden"
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-linear-to-br from-primary/15 via-surface-container to-secondary/15" />
      <div className="relative flex flex-col items-center gap-1.5 text-on-surface-variant/75">
        <div className="w-10 h-10 rounded-xl bg-surface/80 border border-outline-variant/30 flex items-center justify-center">
          <Icons.Layers size={18} className="text-primary/80" />
        </div>
        <span className="text-[10px] font-bold tracking-wider uppercase text-on-surface-variant/70">
          {initials || "CAT"}
        </span>
      </div>
    </div>
  );
};

export const CategoryGrid: React.FC = () => {
  const { categories, isLoading } = useCategories();
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  const localImagesBySlug = useMemo(() => {
    const map = new Map<string, string>();
    for (const card of categoryService.getLocalCategoryCards()) {
      if (card.slug && card.imageUrl) {
        map.set(card.slug, card.imageUrl);
      }
    }
    return map;
  }, []);

  const totalCategoryCount = useMemo(
    () => countActiveCategories(categories),
    [categories],
  );

  const visibleCategories = useMemo(
    () => categories.slice(0, MAX_DISPLAY_CATEGORIES),
    [categories],
  );

  if (!isLoading && visibleCategories.length === 0) {
    return null;
  }

  return (
    <section className="space-y-6 sm:space-y-8 py-8 sm:py-12 border-t border-outline-variant/20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <Icons.Layers size={14} aria-hidden="true" />
            <span>Catalog Taxonomy</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Popular Asset Categories
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant max-w-xl">
            Browse our live marketplace catalog across {visibleCategories.length || MAX_DISPLAY_CATEGORIES} core creative domains.
          </p>
        </div>

        <Link
          to="/categories"
          className="text-xs sm:text-sm font-semibold text-primary hover:underline flex items-center gap-1 shrink-0"
        >
          <span>
            {totalCategoryCount > 0
              ? `All ${totalCategoryCount} Categories`
              : "All Categories"}
          </span>
          <Icons.Next size={14} aria-hidden="true" />
        </Link>
      </div>

      {/* Live Categories Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 sm:gap-4.5">
        {isLoading
          ? Array.from({ length: MAX_DISPLAY_CATEGORIES }).map((_, idx) => (
              <div
                key={`category-grid-skeleton-${idx}`}
                className="flex flex-col rounded-2xl overflow-hidden bg-surface border border-outline-variant/30 min-w-0"
              >
                <Skeleton className="aspect-4/3 w-full rounded-none" />
                <div className="p-3 flex items-center justify-between gap-2">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-3 w-3 rounded-full" />
                </div>
              </div>
            ))
          : visibleCategories.map((category) => {
              const coverUrl = getCategoryCoverUrl(category, localImagesBySlug);
              const showImage = Boolean(coverUrl) && !failedImages[category.id];
              const subCount = category.children?.length ?? 0;

              return (
                <Link
                  key={category.id}
                  to={`/explore?category=${encodeURIComponent(category.slug)}`}
                  className="group flex flex-col rounded-2xl overflow-hidden bg-surface border border-outline-variant/30 hover:border-primary/60 transition-colors duration-150 shadow-2xs hover:shadow-md min-w-0"
                >
                  {/* Thumbnail or Placeholder */}
                  <div className="relative aspect-4/3 w-full overflow-hidden bg-surface-container">
                    {showImage ? (
                      <img
                        src={coverUrl}
                        alt={category.name}
                        loading="lazy"
                        onError={() =>
                          setFailedImages((prev) => ({
                            ...prev,
                            [category.id]: true,
                          }))
                        }
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <CategoryCoverPlaceholder name={category.name} />
                    )}
                    <div className="absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-transparent opacity-50 group-hover:opacity-75 transition-opacity" />
                    {subCount > 0 && (
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/55 text-white/90 border border-white/15 backdrop-blur-xs">
                        {subCount} {subCount === 1 ? "sub" : "subs"}
                      </span>
                    )}
                  </div>

                  {/* Label */}
                  <div className="p-3 flex items-center justify-between gap-1 min-w-0">
                    <span className="text-xs font-bold text-on-surface truncate group-hover:text-primary transition-colors">
                      {category.name}
                    </span>
                    <Icons.Next
                      size={12}
                      aria-hidden="true"
                      className="text-on-surface-variant shrink-0 group-hover:translate-x-0.5 group-hover:text-primary transition-transform"
                    />
                  </div>
                </Link>
              );
            })}
      </div>
    </section>
  );
};

export default CategoryGrid;
