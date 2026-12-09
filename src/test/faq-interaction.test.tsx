import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/site-ui", () => ({
  SiteButton: (props: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button {...props} />,
  SplitBtn: () => null,
  Badge: () => null,
  useCardStack: () => ({ current: null }),
}));

import { Faq } from "@/components/HomeSections";

afterEach(cleanup);

describe("FAQ interactions", () => {
  it("handles repeated opening and closing without leaving another answer expanded", () => {
    render(<Faq />);
    const questions = screen.getAllByRole("button");
    for (const index of [4, 0, 3, 1, 2, 0]) {
      const question = questions[index];
      if (!question) throw new Error("Missing question");
      fireEvent.click(question);
      expect(question).toHaveAttribute("aria-expanded", "true");
      expect(questions.filter((q) => q.getAttribute("aria-expanded") === "true")).toHaveLength(1);
      fireEvent.click(question);
      expect(question).toHaveAttribute("aria-expanded", "false");
      expect(questions.filter((q) => q.getAttribute("aria-expanded") === "true")).toHaveLength(0);
    }
  });

  it("closes the expanded answer when its X is clicked", () => {
    render(<Faq />);
    const question = screen.getByRole("button", { name: /How long does a project take/ });
    expect(question).toHaveAttribute("aria-expanded", "true");
    const icon = question.querySelector(".faq-icon");
    if (!icon) throw new Error("Missing FAQ close control");
    fireEvent.click(icon);
    expect(question).toHaveAttribute("aria-expanded", "false");
  });

  it("reopens an earlier question after opening one below it", () => {
    render(<Faq />);
    const first = screen.getByRole("button", { name: /How long does a project take/ });
    const later = screen.getByRole("button", { name: /What happens after launch/ });
    fireEvent.click(later);
    expect(later).toHaveAttribute("aria-expanded", "true");
    expect(first).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(first);
    expect(first).toHaveAttribute("aria-expanded", "true");
    expect(later).toHaveAttribute("aria-expanded", "false");
  });
});