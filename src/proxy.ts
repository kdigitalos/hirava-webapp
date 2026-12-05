import { proxy } from "./modules/hrms/proxy";

export { proxy };

export const config = {
  // The interview recording upload (up to 150 MB) is excluded: proxy would
  // buffer the body and silently truncate it at experimental.proxyClientMaxBodySize
  // (10 MB by default). The route handler checks origin and size, and the backend
  // authorises the upload with the x-interview-token header.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/voice-interview/public/recording$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff|woff2|ttf|otf|webmanifest)$).*)",
  ],
};
