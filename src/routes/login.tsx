import { createFileRoute } from "@tanstack/react-router";
import { DemoLogin } from "@/components/erp/login";
export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Demo Sign In | Gamage ERP" },
      {
        name: "description",
        content:
          "Enter the Gamage Spices interactive ERP demo workspace. No real account required.",
      },
      { property: "og:title", content: "Demo Sign In | Gamage ERP" },
      {
        property: "og:description",
        content: "Explore the Gamage Spices business management prototype with demo login.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DemoLogin,
});
