import createMiddleware from "next-intl/middleware";
import { routing } from "./src/i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Localize all HTML routes. API routes, Next.js static assets, images and
  // files with extensions are intentionally excluded so they are handled
  // normally (API routes are served by the Axios transport layer).
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
