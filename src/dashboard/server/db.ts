import { MongoClient, type Db } from "mongodb";

let client: Promise<MongoClient> | undefined;
export async function db(): Promise<Db> {
  const uri = process.env["MONGODB_URI"] ?? "mongodb://127.0.0.1:27017";
  client ??= new MongoClient(uri).connect();
  const d = (await client).db(process.env["MONGODB_DB"] ?? "studio");
  indexesReady ??= ensureIndexes(d).catch((e) => { console.error("Index set-up failed, continuing:", e instanceof Error ? e.message : e); });
  await indexesReady;
  return d;
}
let indexesReady: Promise<void> | undefined;
async function ensureIndexes(d: Db) {
  await d.collection("members").createIndex({ email: 1 }, { unique: true });
  await d.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await d.collection("sessions").createIndex({ memberId: 1 });
  await d.collection("views").createIndex({ at: 1 }, { expireAfterSeconds: 730 * 86400 });
  await d.collection("views").createIndex({ kind: 1, day: 1 });
  await d.collection("chat_messages").createIndex({ threadId: 1, at: 1 });
  await d.collection("chat_messages").createIndex({ byId: 1, at: -1 });
  await d.collection("chat_threads").createIndex({ kind: 1, lastAt: -1 });
  await d.collection("audit").createIndex({ at: -1 });
  await d.collection("audit").createIndex({ memberId: 1, at: -1 });
  await d.collection("roles").createIndex({ key: 1 }, { unique: true });
  await d.collection("clients").createIndex({ name: 1 });
  await d.collection("clients").createIndex({ assignedTo: 1 });
  await d.collection("contacts").createIndex({ clientId: 1 });
  await d.collection("projects").createIndex({ clientId: 1 });
  await d.collection("sites").createIndex({ clientId: 1 });
  await d.collection("notes").createIndex({ clientId: 1, at: -1 });
  await d.collection("files").createIndex({ clientId: 1, at: -1 });
  await d.collection("activity").createIndex({ clientId: 1, at: -1 });
  await d.collection("renewals").createIndex({ clientId: 1 });
  await d.collection("renewals").createIndex({ expiresOn: 1 });
  await d.collection("reminders_sent").createIndex({ renewalId: 1 });
  await d.collection("notifications").createIndex({ memberId: 1, at: -1 });
  await d.collection("push_subs").createIndex({ memberId: 1 });
  await d.collection("notifications").createIndex({ memberId: 1, readAt: 1 });
  await d.collection("invoices").createIndex({ clientId: 1, createdAt: -1 });
  await d.collection("invoices").createIndex({ number: 1 }, { unique: true, partialFilterExpression: { number: { $type: "string" } } });
  await d.collection("payments").createIndex({ invoiceId: 1 });
  await d.collection("payments").createIndex({ reference: 1 });
  await d.collection("access_refs").createIndex({ clientId: 1 });
  await d.collection("maintenance").createIndex({ clientId: 1, on: -1 });
  await d.collection("contracts").createIndex({ clientId: 1, updatedAt: -1 });
}
