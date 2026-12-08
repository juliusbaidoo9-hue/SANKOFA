import Link from "next/link";
import { SwaggerDocsClient } from "./SwaggerDocsClient";

export const metadata = {
  title: "Sankofa API Docs — Swagger UI",
  description: "Interactive OpenAPI 3.1 Swagger documentation for the Sankofa /api/v1 REST API.",
};

export default function ApiDocsPage() {
  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--sankofa-off-white)" }}>
      <header
        style={{
          backgroundColor: "var(--sankofa-navy)",
          color: "var(--sankofa-off-white)",
          padding: "16px 32px",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: "12px" }}>
            <Link
              href="/"
              style={{
                color: "var(--sankofa-off-white)",
                textDecoration: "none",
                fontSize: "20px",
                fontWeight: 700,
              }}
            >
              Sankofa
            </Link>
            <span
              style={{
                fontSize: "12px",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--sankofa-coral)",
                fontWeight: 600,
              }}
            >
              API Docs · /api/v1
            </span>
          </div>

          <a
            href="/api/v1/openapi.json"
            style={{
              fontSize: "13px",
              color: "var(--sankofa-mint)",
              textDecoration: "none",
              fontWeight: 500,
            }}
          >
            OpenAPI JSON ↗
          </a>
        </div>
      </header>

      <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "16px 24px 64px" }}>
        <SwaggerDocsClient />
      </main>
    </div>
  );
}
