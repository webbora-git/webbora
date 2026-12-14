import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db } from "../server/db";
import { requireMember } from "../server/session";
import { pushPublicKey, subId, type PushSub } from "../server/push";
import { getRequestHeader } from "@tanstack/react-start/server";

export const pushConfig = createServerFn({ method: "GET" }).handler(async () => {
  await requireMember();
  return { key: pushPublicKey() };
});

export const savePushSub = createServerFn({ method: "POST" })
  .inputValidator(z.object({ endpoint: z.string().url().max(1000).refine((u) => u.startsWith("https://"), "Must be https"), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) }))
  .handler(async ({ data }) => {
    const cur = await requireMember();
    await (await db()).collection<PushSub>("push_subs").replaceOne({ _id: subId(data.endpoint) }, { memberId: cur.me.id, endpoint: data.endpoint, keys: data.keys, ua: (getRequestHeader("user-agent") ?? "").slice(0, 200), at: new Date() }, { upsert: true });
    return { ok: true as const };
  });

export const removePushSub = createServerFn({ method: "POST" }).inputValidator(z.object({ endpoint: z.string().max(1000) })).handler(async ({ data }) => {
  const cur = await requireMember();
  await (await db()).collection<PushSub>("push_subs").deleteOne({ _id: subId(data.endpoint), memberId: cur.me.id });
  return { ok: true as const };
});
