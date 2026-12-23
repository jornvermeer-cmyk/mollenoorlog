import { ErrorComponent, Link, rootRouteId, useMatch, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

// After a new version goes live, a page that was already open asks for code files that no longer exist.
// Safari says "Importing a module script failed", Chrome "Failed to fetch dynamically imported module".
// Reloading gets the new version; once per 30 seconds, so a real error cannot make it reload forever.
const STALE = /dynamically imported module|Importing a module script failed|error loading dynamically imported|Failed to fetch|Load failed|ChunkLoadError/i;
export function reloadForNewVersion() {
  try {
    const last = Number(sessionStorage.getItem("gg-reloaded") || 0);
    if (Date.now() - last < 30000) return false;
    sessionStorage.setItem("gg-reloaded", String(Date.now()));
  } catch { /* no storage: reload anyway */ }
  window.location.reload();
  return true;
}

export function DefaultCatchBoundary({ error }) {
  const stale = STALE.test(String(error?.message || error || ""));
  useEffect(() => { if (stale) reloadForNewVersion(); }, [stale]);
  const router = useRouter();
  const isRoot = useMatch({ strict: false, select: (state) => state.id === rootRouteId });

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 py-24">
      <ErrorComponent error={error} />
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => router.invalidate()}>
          Try again
        </Button>
        <Button asChild>{isRoot ? <Link to="/">Home</Link> : <Link to="/" onClick={(e) => { e.preventDefault(); window.history.back(); }}>Go back</Link>}</Button>
      </div>
    </div>
  );
}
