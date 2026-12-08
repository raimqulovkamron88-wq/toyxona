import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

// The site is a browser-only app (reads localStorage, window and hash on first render).
const ToyxonaApp = lazy(() => import("@/components/toyxona/App.jsx"));

const TITLE = "Navro’z To’yxonasi — Jarqo’rg’on";
const DESC = "Jarqo’rg’on tumanidagi Navro’z to’yxonasi: 3 ta zal, to’y va tug’ilgan kun bayramlari, onlayn bron, ochiq narxlar.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: "To’y va tug’ilgan kun uchun zallar. Sanani onlayn band qiling." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const fallback = <div style={{ minHeight: "100vh", background: "#fbf8f3" }} />;
  return (
    <ClientOnly fallback={fallback}>
      <Suspense fallback={fallback}>
        <ToyxonaApp />
      </Suspense>
    </ClientOnly>
  );
}
