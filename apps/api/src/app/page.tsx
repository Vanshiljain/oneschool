export default function ApiHomePage() {
  return (
    <main>
      <h1>SchoolOS API</h1>
      <p>API version 1 is available under /api/v1.</p>
      <p>
        <a href="/api/v1/health">Health status</a>
      </p>
      <p>
        <a href="/api/v1/openapi.json">OpenAPI specification</a>
      </p>
    </main>
  )
}
