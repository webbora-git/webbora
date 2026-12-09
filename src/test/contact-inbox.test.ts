import { describe, expect, it } from "vitest";
import { contact, emailLink, inboxForMessage, inboxForPath } from "@/lib/contact";

describe("contact inbox routing", () => {
  it("sends Terms and Privacy visitors to info", () => {
    expect(inboxForPath("/terms")).toBe("info");
    expect(inboxForPath("/privacy")).toBe("info");
  });
  it("sends every other page to hello", () => {
    expect(inboxForPath("/")).toBe("hello");
    expect(inboxForPath("/portfolio")).toBe("hello");
    expect(inboxForPath("/contact")).toBe("hello");
  });
  it("sends existing clients asking for help to support", () => {
    expect(inboxForMessage("I need help with my project")).toBe("support");
  });
  it("sends new project and pricing questions to hello", () => {
    expect(inboxForMessage("I need a website")).toBe("hello");
    expect(inboxForMessage("I have a question about pricing")).toBe("hello");
  });
  it("builds the email link for the chosen inbox", () => {
    expect(emailLink("Hi", "x", "support").startsWith(`mailto:${contact.emails.support}?`)).toBe(true);
  });
});
