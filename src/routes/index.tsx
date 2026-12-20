import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/erp/dashboard";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Executive Dashboard | Gamage ERP" },
      {
        name: "description",
        content:
          "Gamage Spices executive workspace for sales, inventory, production and financial performance. Interactive ERP demonstration.",
      },
      { property: "og:title", content: "Executive Dashboard | Gamage ERP" },
      {
        property: "og:description",
        content:
          "A connected business workspace for Gamage Spices. Explore the interactive ERP demonstration.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});
