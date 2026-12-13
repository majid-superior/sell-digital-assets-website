// src/features/website/pages/AssetQualityStandardsPage.tsx
import React from "react";
import { Icons } from "@/lib/icons/index.ts";
import { Card } from "@/components/ui/index.ts";
import { InfoPageShell } from "@/features/website/components/InfoPageShell.tsx";

export const AssetQualityStandardsPage: React.FC = () => {
  return (
    <InfoPageShell
      badgeLabel="Quality Assurance"
      badgeIcon={<Icons.Verified size={13} />}
      secondaryBadge="Technical Spec"
      title="Asset Quality & Packaging Standards"
      subtitle="Every digital asset published on our marketplace must meet strict technical, organizational, and presentation benchmarks so buyers can drop assets straight into production."
      toc={[
        { id: "file-limits", label: "File Limits & Formats" },
        { id: "category-specs", label: "Category Benchmarks" },
        { id: "presentation", label: "Thumbnails & Previews" },
        { id: "packaging", label: "Archive Hygiene & Docs" },
      ]}
      relatedLinks={[
        { label: "Creator Guidelines", href: "/creator-guidelines" },
        { label: "Seller Handbook", href: "/seller-handbook" },
        { label: "Documentation", href: "/docs" },
      ]}
    >
      {/* File & Media Specifications */}
      <section id="file-limits" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          1. Upload Limits &amp; Supported Formats
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <h3 className="font-bold text-sm text-primary flex items-center gap-1.5">
              <Icons.Package size={16} /> Deliverable Packages
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-on-surface-variant">
              <li>Maximum deliverable archive size: <strong>500 MB</strong> per package.</li>
              <li>Accepted containers: <code className="text-xs bg-surface-container px-1 rounded">.zip</code>, <code className="text-xs bg-surface-container px-1 rounded">.tar.gz</code>, <code className="text-xs bg-surface-container px-1 rounded">.7z</code>, or verified native source files.</li>
              <li>All deliverables are checksummed (SHA-256) and scanned for malware prior to buyer access.</li>
            </ul>
          </Card>

          <Card className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2">
            <h3 className="font-bold text-sm text-secondary flex items-center gap-1.5">
              <Icons.Image size={16} /> Showcase Images &amp; Thumbnails
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-on-surface-variant">
              <li>Maximum showcase image size: <strong>10 MB</strong> per image.</li>
              <li>Accepted formats: High-resolution <code className="text-xs bg-surface-container px-1 rounded">PNG</code>, <code className="text-xs bg-surface-container px-1 rounded">JPG/JPEG</code>, or <code className="text-xs bg-surface-container px-1 rounded">WebP</code>.</li>
              <li>Recommended cover aspect ratio: <strong>16:9</strong> (minimum 1280×720px) with crisp, uncluttered typography.</li>
            </ul>
          </Card>
        </div>
      </section>

      {/* Category Benchmarks */}
      <section id="category-specs" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          2. Category-Specific Technical Standards
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              title: "UI / UX Kits & Design Systems",
              points: [
                "Properly named frames, Auto Layout / responsive constraints, and reusable component variants.",
                "Consistent color, typography, and spacing tokens/variables.",
                "Zero broken font links; include a list of free/licensed font sources.",
              ],
            },
            {
              title: "3D Models & PBR Assets",
              points: [
                "Clean quad/tri topology without non-manifold geometry or flipped normals.",
                "Non-overlapping UV unwraps and organized PBR texture maps (Albedo, Normal, Roughness, Metallic).",
                "Standard interchange formats included (.GLB/.GLTF, .FBX, .OBJ, or .BLEND) with poly-count disclosed.",
              ],
            },
            {
              title: "Icons & Vector Graphics",
              points: [
                "Clean vector paths, aligned pixel grids, and consistent stroke weights.",
                "Optimized SVG files free of bloated editor metadata, plus optional PNG exports.",
                "Logical folder grouping by style (outline, solid, duotone) and category.",
              ],
            },
            {
              title: "Code Templates & Boilerplates",
              points: [
                "Builds cleanly with zero TypeScript or linter errors on a fresh install.",
                "Lockfile and explicit runtime/framework versions documented in README.md.",
                "No hardcoded API keys, secrets, or dead third-party endpoints.",
              ],
            },
          ].map((spec) => (
            <Card key={spec.title} className="p-4 sm:p-5 rounded-2xl bg-surface border border-outline-variant/30 space-y-2.5">
              <h3 className="font-bold text-sm text-on-surface">{spec.title}</h3>
              <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                {spec.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </section>

      {/* Presentation */}
      <section id="presentation" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          3. Presentation &amp; Watermark Policy
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Showcase screenshots must clearly represent the actual deliverable. Do not add external marketplace logos, misleading &ldquo;free&rdquo; badges on paid items, or heavy opaque watermarks that obscure product quality. Our platform automatically protects high-resolution previews where enabled.
        </p>
      </section>

      {/* Packaging Hygiene */}
      <section id="packaging" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          4. Archive Hygiene &amp; Required Documentation
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-on-surface-variant leading-relaxed">
          <li>Remove OS junk files (<code className="text-xs bg-surface-container px-1 rounded">__MACOSX</code>, <code className="text-xs bg-surface-container px-1 rounded">.DS_Store</code>, <code className="text-xs bg-surface-container px-1 rounded">Thumbs.db</code>, <code className="text-xs bg-surface-container px-1 rounded">node_modules</code>) before compressing.</li>
          <li>Include a clear <code className="text-xs bg-surface-container px-1 rounded">README.md</code> or <code className="text-xs bg-surface-container px-1 rounded">INSTALLATION.pdf</code> covering setup steps, compatibility, and support contact instructions.</li>
          <li>Include a <code className="text-xs bg-surface-container px-1 rounded">CHANGELOG.md</code> when publishing updated versions so returning buyers know what changed.</li>
        </ul>
      </section>
    </InfoPageShell>
  );
};

export default AssetQualityStandardsPage;
