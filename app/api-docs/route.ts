const SWAGGER_VERSION = "5.17.14";

const HTML = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Fuse — API Reference</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@${SWAGGER_VERSION}/swagger-ui.css" />
    <style>
      body { margin: 0; background: #f5f7fa; font-family: ui-sans-serif, system-ui, sans-serif; }
      .fuse-header {
        background: #003a70;
        color: white;
        padding: 12px 24px;
        display: flex;
        align-items: center;
        gap: 12px;
        box-shadow: 0 1px 0 rgba(0,0,0,0.05);
      }
      .fuse-header a {
        color: white;
        text-decoration: none;
        font-size: 13px;
        opacity: 0.85;
        margin-left: auto;
      }
      .fuse-header a:hover { opacity: 1; }
      .fuse-brand { font-weight: 600; font-size: 16px; }
      .fuse-tag { font-size: 11px; letter-spacing: 0.15em; text-transform: uppercase; opacity: 0.7; }
      .topbar { display: none; }
      .swagger-ui .info { margin: 24px 0; }
      .swagger-ui .info .title { color: #003a70; }
      .swagger-ui .scheme-container {
        background: #fff;
        box-shadow: 0 1px 0 #e5e9f0;
        padding: 16px 0;
      }
      .swagger-ui .opblock-tag { color: #001f3f; }
      .swagger-ui .opblock.opblock-get .opblock-summary-method { background: #003a70; }
      .swagger-ui .opblock.opblock-post .opblock-summary-method { background: #16a34a; }
      .swagger-ui .opblock.opblock-put .opblock-summary-method { background: #f59e0b; }
      .swagger-ui .opblock.opblock-delete .opblock-summary-method { background: #d50032; }
      #swagger-ui { max-width: 1280px; margin: 0 auto; padding: 0 16px; }
    </style>
  </head>
  <body>
    <div class="fuse-header">
      <span class="fuse-brand">Fuse</span>
      <span class="fuse-tag">Credit & Risk API</span>
      <a href="/credit-queue?view=baskets">← Back to app</a>
    </div>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@${SWAGGER_VERSION}/swagger-ui-bundle.js" crossorigin></script>
    <script src="https://unpkg.com/swagger-ui-dist@${SWAGGER_VERSION}/swagger-ui-standalone-preset.js" crossorigin></script>
    <script>
      window.addEventListener('load', function () {
        window.ui = SwaggerUIBundle({
          url: '/api-docs/openapi.json',
          dom_id: '#swagger-ui',
          deepLinking: true,
          docExpansion: 'list',
          defaultModelsExpandDepth: 1,
          tagsSorter: 'alpha',
          operationsSorter: 'alpha',
          presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
          layout: 'BaseLayout',
        });
      });
    </script>
  </body>
</html>`;

export function GET() {
  return new Response(HTML, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
