declare module "swagger-ui-dist/swagger-ui-bundle" {
  interface SwaggerUIConfig {
    domNode?: HTMLElement | null;
    dom_id?: string;
    url?: string;
    spec?: Record<string, unknown>;
    docExpansion?: "list" | "full" | "none";
    defaultModelsExpandDepth?: number;
    persistAuthorization?: boolean;
    displayRequestDuration?: boolean;
    filter?: boolean | string;
    tryItOutEnabled?: boolean;
  }

  function SwaggerUIBundle(config: SwaggerUIConfig): unknown;
  export default SwaggerUIBundle;
}
