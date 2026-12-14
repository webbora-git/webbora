import { createFileRoute, redirect } from "@tanstack/react-router";
import { BRAND } from "@/lib/brand";
import { useState } from "react";
import { portalDownload, portalFiles } from "@/dashboard/api/clients.functions";
import { Btn, Card, Notice, PageTitle, message, when } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/files")({
  staticData: { sitemap: false },
  // Staff keep client files on the client page; this page is the client's own view.
  loader: async () => { try { return await portalFiles(); } catch { throw redirect({ to: "/dashboard/clients" }); } },
  component: Files,
});

const size = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

function Files() {
  const files = Route.useLoaderData(), [err, setErr] = useState("");
  const get = async (id: string) => {
    setErr("");
    try {
      const f = await portalDownload({ data: { id } });
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([Uint8Array.from(atob(f.base64), (c) => c.charCodeAt(0))], { type: f.type })); a.download = f.name; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { setErr(message(e)); }
  };
  return (
    <>
      <PageTitle title="Files" />
      <Card>
        <p className="mb-3 text-sm text-taupe">Documents the {BRAND} team has shared with you.</p>
        {err && <Notice>{err}</Notice>}
        {files.length === 0 ? <p className="text-sm text-taupe">Nothing has been shared with you yet.</p> : (
          <ul className="divide-y divide-ink/5">
            {files.map((f) => <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><span className="min-w-0 break-all"><b className="font-semibold">{f.name}</b><br /><span className="text-taupe">{size(f.size)} · {when(f.at)}</span></span><Btn tone="light" onClick={() => void get(f.id)}>Download</Btn></li>)}
          </ul>
        )}
      </Card>
    </>
  );
}
