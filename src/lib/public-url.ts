/**
 * Absolute URL on the app's public address, for redirects.
 *
 * Behind the AWS load balancer the Next.js server only knows its container's internal name
 * (ip-172-…compute.internal:3000), so request.url must not be used as the base of a redirect.
 * APP_BASE_URL is the public address; locally it falls back to the request.
 */
export function publicUrl(path: string, request: { url: string }): URL {
  return new URL(path, process.env.APP_BASE_URL || request.url);
}
