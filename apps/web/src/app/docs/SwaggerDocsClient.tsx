"use client";

import { useEffect, useRef } from "react";
import SwaggerUIBundle from "swagger-ui-dist/swagger-ui-bundle";
import "swagger-ui-dist/swagger-ui.css";
import "./swagger-sankofa.css";

export function SwaggerDocsClient() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    SwaggerUIBundle({
      domNode: containerRef.current,
      url: "/api/v1/openapi.json",
      docExpansion: "list",
      defaultModelsExpandDepth: 1,
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      tryItOutEnabled: true,
    });
  }, []);

  return <div ref={containerRef} className="sankofa-swagger-root" />;
}
