import type { Draftable, Phase } from "../lib/contracts";
export type ContractDoc = Draftable & {
  _id: string; clientId: string; status: "draft" | "sent" | "signed" | "superseded";
  comments?: { at: Date; byName: string; fromClient: boolean; text: string }[]; supersededReason?: string; sentAt: Date | null; sentById: string | null;
  company: { name: string; at: Date } | null;
  signature: { name: string; at: Date; ip: string; ua: string; image: string; hash: string } | null;
  createdBy: string; createdAt: Date; updatedAt: Date;
  /** Read-only public link: only the hash of the token is kept. */
  share?: { hash: string; expiresAt: Date; createdAt: Date; byName: string; views: number } | null;
};
export type { Phase };
