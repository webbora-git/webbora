import { createFileRoute } from "@tanstack/react-router";

/** Shows whether the dashboard can reach its database. It never prints the connection string or any data. */
export const Route = createFileRoute("/health")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const out: Record<string, unknown> = { site: "ok", mongodbUriSet: !!process.env["MONGODB_URI"], mongodbDb: process.env["MONGODB_DB"] ?? "studio (default)" };
        try {
          const { db } = await import("@/dashboard/server/db");
          const d = await db();
          await d.command({ ping: 1 });
          out["database"] = "ok";
          out["members"] = await d.collection("members").estimatedDocumentCount();
        } catch (e) {
          out["database"] = "failed";
          out["reason"] = (e instanceof Error ? `${e.name}: ${e.message}` : String(e)).replace(/mongodb(\+srv)?:\/\/[^\s]+/g, "[uri hidden]").slice(0, 300);
        }
        return new Response(JSON.stringify(out, null, 2), { headers: { "content-type": "application/json", "cache-control": "no-store" } });
      },
    },
  },
});
