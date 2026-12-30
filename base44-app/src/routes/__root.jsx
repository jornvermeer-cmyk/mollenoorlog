import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { DefaultCatchBoundary, reloadForNewVersion } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/AuthContext";
import { Base44Scripts } from "base44:document";
import appCss from "@/index.css?url";
import { countUsage } from "@/lib/usage";
import { keepUpToDate } from "@/lib/update";

export const Route = createRootRoute({
  // Per-page <title>/meta come from each route's head(); this is the shared base.
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Goeie Games" },
      { name: "description", content: "Neonknal, Goudgraai, Bubbelbaai, Sleelijn, Mollenoorlog en nog veel meer spelletjes. Kies je speler en jaag op de highscores!" },
      { name: "theme-color", content: "#141a33" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Goeie Games" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
    ],
    // No icon link: the platform adds the app's logo when serving.
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Bungee&family=Nunito:wght@600;800;900&display=swap" },
    ],
  }),
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
  component: RootComponent,
});

function RootComponent() {
  // a code file of an older version could not load (a new version went live): get the new one
  useEffect(() => {
    const onFail = (e) => { if (reloadForNewVersion()) e.preventDefault(); };
    window.addEventListener("vite:preloadError", onFail);
    return () => window.removeEventListener("vite:preloadError", onFail);
  }, []);
  // anonymous count of devices and home-screen installs
  useEffect(() => countUsage(), []);
  // a newer version online: load it the next time the main menu shows
  useEffect(() => keepUpToDate(), []);
  return (
    <AuthProvider>
      <Outlet />
      <Toaster />
    </AuthProvider>
  );
}

// The document. There is no index.html: the server renders <html> from here.
function RootDocument({ children }) {
  return (
    <html lang="nl">
      <head>
        <HeadContent />
      </head>
      {/* data-react-root: the builder's preview bridge looks for #root and falls back to this. */}
      <body data-react-root="true">
        {children}
        <Base44Scripts />
        <Scripts />
      </body>
    </html>
  );
}
