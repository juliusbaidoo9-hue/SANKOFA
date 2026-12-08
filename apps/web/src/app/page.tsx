import Link from "next/link";

export default function AdminPlaceholderPage() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header
        style={{
          backgroundColor: "var(--sankofa-navy)",
          color: "var(--sankofa-off-white)",
          padding: "20px 32px",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
        }}
      >
        <div
          style={{
            maxWidth: "880px",
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
          }}
        >
          <div>
            <span style={{ fontSize: "22px", fontWeight: 700, letterSpacing: "-0.01em" }}>
              Sankofa
            </span>
            <span
              style={{
                marginLeft: "12px",
                fontSize: "12px",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "var(--sankofa-coral)",
                fontWeight: 600,
              }}
            >
              Admin &amp; API
            </span>
          </div>
          <span
            style={{
              fontSize: "12px",
              color: "var(--sankofa-mint)",
              fontWeight: 500,
            }}
          >
            Phase 1
          </span>
        </div>
      </header>

      <main
        style={{
          flex: 1,
          maxWidth: "880px",
          width: "100%",
          margin: "0 auto",
          padding: "48px 32px",
        }}
      >
        <p
          style={{
            fontSize: "12px",
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            color: "var(--sankofa-coral)",
            fontWeight: 600,
            marginBottom: "12px",
          }}
        >
          An MBA in your pocket
        </p>

        <h1
          style={{
            fontSize: "32px",
            lineHeight: 1.25,
            color: "var(--sankofa-navy)",
            marginBottom: "16px",
            fontWeight: 700,
            letterSpacing: "-0.02em",
          }}
        >
          Sankofa Administration &amp; API Host
        </h1>

        <p
          style={{
            fontSize: "16px",
            maxWidth: "640px",
            color: "var(--sankofa-charcoal)",
            marginBottom: "32px",
          }}
        >
          This application hosts the internal CMS and the versioned <code>/api/v1</code> modular
          backend for Sankofa. Use the interactive Swagger docs below to inspect and test endpoints
          as we build each feature.
        </p>

        <section
          style={{
            borderTop: "1px solid var(--sankofa-light-grey)",
            paddingTop: "24px",
            display: "grid",
            gap: "20px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h2 style={{ fontSize: "18px", color: "var(--sankofa-navy)", marginBottom: "4px" }}>
                Editorial CMS
              </h2>
              <p style={{ fontSize: "14px", color: "#4a5872" }}>
                Write and review cards, check AI drafts and manage the quiz bank.
              </p>
            </div>
            <Link
              href="/admin"
              style={{
                display: "inline-block",
                padding: "10px 18px",
                backgroundColor: "var(--sankofa-coral)",
                color: "var(--sankofa-navy)",
                textDecoration: "none",
                borderRadius: "10px",
                fontSize: "14px",
                fontWeight: 600,
              }}
            >
              Open the CMS
            </Link>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h2 style={{ fontSize: "18px", color: "var(--sankofa-navy)", marginBottom: "4px" }}>
                Interactive API Docs (Swagger UI)
              </h2>
              <p style={{ fontSize: "14px", color: "#525252" }}>
                Browse OpenAPI 3.1 schemas, authorize with Firebase JWT, and test{" "}
                <code>/api/v1</code> endpoints.
              </p>
            </div>
            <Link
              href="/docs"
              style={{
                display: "inline-block",
                padding: "10px 18px",
                backgroundColor: "var(--sankofa-navy)",
                color: "#ffffff",
                textDecoration: "none",
                borderRadius: "10px",
                fontSize: "14px",
                fontWeight: 600,
              }}
            >
              Open /docs
            </Link>
          </div>

          <div
            style={{
              borderTop: "1px solid var(--sankofa-light-grey)",
              paddingTop: "20px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <h2 style={{ fontSize: "18px", color: "var(--sankofa-navy)", marginBottom: "4px" }}>
                API Health Check
              </h2>
              <p style={{ fontSize: "14px", color: "#525252" }}>
                Verify the modular backend service and PostgreSQL connectivity status.
              </p>
            </div>
            <Link
              href="/api/v1/health"
              style={{
                display: "inline-block",
                padding: "10px 18px",
                backgroundColor: "var(--sankofa-navy)",
                color: "var(--sankofa-off-white)",
                textDecoration: "none",
                borderRadius: "10px",
                fontSize: "14px",
                fontWeight: 500,
              }}
            >
              GET /api/v1/health
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
