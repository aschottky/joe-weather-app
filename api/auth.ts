// Better Auth's endpoints under /api/auth/*. Bare Vercel functions have no catch-all routes,
// so vercel.json rewrites /api/auth/<path> to /api/auth?authPath=<path>; rebuild the original
// URL before handing it over. (Local dev passes /api/auth/<path> straight through.)

import { auth } from './_auth.js';

function toAuthRequest(request: Request): Request {
  const url = new URL(request.url);
  const sub = url.searchParams.get('authPath');
  if (sub === null) return request;
  url.searchParams.delete('authPath');
  const target = new URL(`/api/auth/${sub}`, url.origin);
  url.searchParams.forEach((v, k) => target.searchParams.append(k, v));
  return new Request(target, request);
}

export const GET = (request: Request) => auth.handler(toAuthRequest(request));
export const POST = GET;
