/** `GET /api/health`: whether the server functions run at all. Says nothing else to a stranger. */
export function GET(): Response {
  return Response.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } })
}
