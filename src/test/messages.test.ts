import { describe, expect, it } from "vitest";
import { channelsOf, handlersFor, splitLinks, threadId } from "../dashboard/lib/messages";

const fin = (id: string, routing: { channels: string[] | null; clients: string[] | null } | null = null) => ({ id, role: "finance_manager", routing });

describe("channelsOf", () => {
  it("uses the role default until someone chooses otherwise", () => {
    expect(channelsOf("finance_manager")).toEqual(["finance"]);
    expect(channelsOf("developer", { channels: ["finance", "support"] })).toEqual(["finance", "support"]);
    expect(channelsOf("unknown_role")).toEqual([]);
  });
});
describe("handlersFor", () => {
  it("sends to everyone on the desk by default", () => {
    expect(handlersFor([fin("a"), fin("b")], "abcd", "finance").sort()).toEqual(["a", "b"]);
  });
  it("sends a named client's messages only to the person it was given to", () => {
    expect(handlersFor([fin("a", { channels: null, clients: ["abcd"] }), fin("b"), fin("c")], "abcd", "finance")).toEqual(["a"]);
  });
  it("keeps a person limited to named clients out of the shared pool", () => {
    expect(handlersFor([fin("a", { channels: null, clients: ["abcd"] }), fin("b")], "other", "finance")).toEqual(["b"]);
  });
  it("ignores people who do not cover the desk", () => {
    expect(handlersFor([{ id: "d", role: "developer", routing: null }], "x", "finance")).toEqual([]);
    expect(handlersFor([{ id: "d", role: "developer", routing: { channels: null, clients: ["x"] } }], "x", "finance")).toEqual([]);
  });
});
describe("splitLinks and thread ids", () => {
  it("turns only http and https addresses into links and trims punctuation", () => {
    expect(splitLinks("see https://a.co/x, and javascript:alert(1)")).toEqual([{ t: "see ", link: false }, { t: "https://a.co/x", link: true }, { t: ", and javascript:alert(1)", link: false }]);
  });
  it("gives a direct message the same id from both sides", () => {
    expect(threadId.dm("b", "a")).toBe(threadId.dm("a", "b"));
  });
});
