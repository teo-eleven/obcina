/** A JSON answer that no cache keeps. */
export const answer = (body: unknown, status: number): Response =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
