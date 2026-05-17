// The proxy (src/proxy.ts) handles all / redirects for authenticated users.
// Unauthenticated users are sent to /login by the proxy.
// This page only renders if the proxy somehow passes through — treat as a fallback.
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function RootPage() {
  redirect("/login");
}
