import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { listNotifications, markNotificationsRead } from "@/dashboard/api/renewals.functions";
import { Btn, Card, PageTitle, when } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/notifications")({
  staticData: { sitemap: false }, loader: () => listNotifications(), component: Notifications });

function Notifications() {
  const { notifications } = Route.useLoaderData();
  const router = useRouter();
  const unread = notifications.filter((n) => !n.read).length;
  const mark = async (id?: string) => { await markNotificationsRead({ data: id ? { id } : {} }); window.dispatchEvent(new Event("studio-notifications")); await router.invalidate(); };
  return (
    <>
      <PageTitle title="Notifications">{unread > 0 && <Btn tone="light" onClick={() => void mark()}>Mark all as read</Btn>}</PageTitle>
      <Card>
        {notifications.length === 0 ? <p className="text-sm text-taupe">Nothing yet. Renewal reminders appear here.</p> : (
          <ul className="divide-y divide-ink/5">
            {notifications.map((n) => (
              <li key={n.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-3 text-sm">
                <div className="min-w-0"><p className={n.read ? "text-taupe" : "font-bold"}>{!n.read && <span aria-label="Unread" className="mr-2 inline-block size-2 rounded-full bg-violet" />}{n.title}</p><p className="text-taupe">{n.body}</p><p className="mt-0.5 text-xs text-taupe">{when(n.at)}</p></div>
                <div className="flex gap-2"><Link to={n.link} className="rounded-xl bg-surface px-3 py-2 text-sm font-semibold" onClick={() => void mark(n.id)}>Open</Link>{!n.read && <Btn tone="light" onClick={() => void mark(n.id)}>Mark read</Btn>}</div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
