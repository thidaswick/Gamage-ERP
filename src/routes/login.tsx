import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/erp/login";
export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign In | Gamage ERP" },
      {
        name: "description",
        content: "Sign in to the Gamage Spices business management workspace.",
      },
      { property: "og:title", content: "Sign In | Gamage ERP" },
      {
        property: "og:description",
        content: "Sign in to the Gamage Spices business management workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});
