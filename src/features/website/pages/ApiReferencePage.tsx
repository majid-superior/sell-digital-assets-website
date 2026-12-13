// src/features/website/pages/ApiReferencePage.tsx
import React from "react";
import { Icons } from "@/lib/icons/index.ts";
import { Badge, Card } from "@/components/ui/index.ts";
import { InfoPageShell } from "@/features/website/components/InfoPageShell.tsx";
import { useOrganization } from "@/hooks/useOrganization.ts";

const ENDPOINTS = [
  {
    method: "POST",
    path: "/api/v1/auth/signin",
    auth: "Public",
    description: "Authenticate a user and obtain a short-lived JWT access token plus refresh token.",
  },
  {
    method: "POST",
    path: "/api/v1/auth/refresh",
    auth: "Refresh Token",
    description: "Rotate an expired access token without re-entering credentials.",
  },
  {
    method: "GET",
    path: "/api/v1/assets",
    auth: "Public",
    description: "Query published digital assets with category, search, price range, sorting, and pagination.",
  },
  {
    method: "GET",
    path: "/api/v1/assets/:slug",
    auth: "Public",
    description: "Retrieve detailed metadata, screenshots, license tiers, and creator storefront info for an asset.",
  },
  {
    method: "GET",
    path: "/api/v1/buyer/licenses",
    auth: "Bearer JWT",
    description: "List cryptographic license keys and tier entitlements owned by the authenticated buyer.",
  },
  {
    method: "POST",
    path: "/api/v1/downloads/:assetId/sign",
    auth: "Bearer JWT",
    description: "Generate a short-lived (15-minute) cryptographically signed URL for an entitled digital deliverable.",
  },
];

export const ApiReferencePage: React.FC = () => {
  const { organization } = useOrganization();
  const brandName = organization?.shortName ?? organization?.name ?? "AssetDrop";

  return (
    <InfoPageShell
      badgeLabel="Developers"
      badgeIcon={<Icons.Performance size={13} />}
      secondaryBadge="REST API v1"
      title={`${brandName} API Reference`}
      subtitle="Integrate catalog discovery, license entitlement checks, and signed deliverable downloads into your developer workflows and CI/CD pipelines."
      toc={[
        { id: "authentication", label: "Authentication" },
        { id: "endpoints", label: "Core Endpoints" },
        { id: "rate-limits", label: "Rate Limits & Fair Use" },
        { id: "error-format", label: "Error Responses" },
      ]}
      relatedLinks={[
        { label: "Documentation", href: "/docs" },
        { label: "Security & Trust", href: "/security" },
        { label: "Terms of Service", href: "/terms" },
      ]}
    >
      {/* Authentication */}
      <section id="authentication" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          1. Authentication &amp; Headers
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Authenticated endpoints require a valid JSON Web Token (JWT) sent in the <code className="text-xs bg-surface-container px-1.5 py-0.5 rounded">Authorization</code> header over HTTPS:
        </p>
        <Card className="p-4 rounded-xl bg-surface-container/60 border border-outline-variant/30 overflow-x-auto w-full overscroll-x-contain">
          <pre className="text-xs font-mono text-on-surface leading-relaxed">
{`Authorization: Bearer <your_access_token>
Accept: application/json
Content-Type: application/json`}
          </pre>
        </Card>
      </section>

      {/* Core Endpoints */}
      <section id="endpoints" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          2. Core REST Endpoints
        </h2>
        <div className="overflow-x-auto w-full overscroll-x-contain rounded-2xl border border-outline-variant/30 bg-surface">
          <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-outline-variant/30 bg-surface-container/50 text-xs uppercase tracking-wider text-on-surface-variant">
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Endpoint</th>
                <th className="py-3 px-4">Auth</th>
                <th className="py-3 px-4">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-on-surface-variant">
              {ENDPOINTS.map((ep) => (
                <tr key={`${ep.method}-${ep.path}`}>
                  <td className="py-3 px-4">
                    <Badge variant={ep.method === "POST" ? "secondary" : "primary"} size="sm">
                      {ep.method}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-on-surface">
                    {ep.path}
                  </td>
                  <td className="py-3 px-4 text-xs">{ep.auth}</td>
                  <td className="py-3 px-4 text-xs sm:text-sm">{ep.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Rate Limits */}
      <section id="rate-limits" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          3. Rate Limits &amp; Acceptable API Usage
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-on-surface-variant leading-relaxed">
          <li>Public catalog endpoints are rate-limited per IP to prevent automated scraping and abusive crawling.</li>
          <li>Authenticated endpoints enforce per-token burst limits, with strict anomaly detection on signed download URL minting.</li>
          <li>Automated harvesting of creator catalogs, preview imagery, or user profiles violates our Terms of Service and results in immediate IP and token revocation.</li>
        </ul>
      </section>

      {/* Error Format */}
      <section id="error-format" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
          4. Standard JSON Response &amp; Error Format
        </h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          All API responses follow a predictable JSON envelope so client integrations can handle validation and authorization states cleanly:
        </p>
        <Card className="p-4 rounded-xl bg-surface-container/60 border border-outline-variant/30 overflow-x-auto w-full overscroll-x-contain">
          <pre className="text-xs font-mono text-on-surface leading-relaxed">
{`{
  "success": false,
  "message": "Invalid or expired license entitlement",
  "code": "LICENSE_NOT_FOUND"
}`}
          </pre>
        </Card>
      </section>
    </InfoPageShell>
  );
};

export default ApiReferencePage;
