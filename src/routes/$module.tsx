import { createFileRoute, notFound } from "@tanstack/react-router";
import { ModulePage } from "@/components/erp/module-page";
import { modules } from "@/lib/erp/data";
export const Route = createFileRoute("/$module")({
  validateSearch: (search: Record<string, unknown>): { action?: string } =>
    typeof search["action"] === "string" ? { action: search["action"] } : {},
  beforeLoad: ({ params }) => {
    if (!modules[params.module] || params.module === "dashboard") throw notFound();
  },
  head: ({ params }) => {
    const title = `${modules[params.module]?.title ?? "Business Workspace"} | Gamage ERP`;
    const description = `Manage ${modules[params.module]?.title.toLowerCase() ?? "business operations"} for Gamage Spices in the interactive Gamage ERP demonstration.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: BusinessModule,
});
function BusinessModule() {
  const { module } = Route.useParams();
  const { action } = Route.useSearch();
  return <ModulePage key={module} module={module} {...(action ? { action } : {})} />;
}
