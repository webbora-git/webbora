import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HERO_TEXT_MS, useHeroCycle } from "@/lib/hero-cycle";
import { experienceYears } from "@/lib/site-facts";

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("hero progress", () => {
  it("keeps welcome and the original headline on the first stick for twice a normal step", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useHeroCycle(4, true));
    expect(result.current.isWelcome).toBe(true);
    expect(result.current.duration).toBe(HERO_TEXT_MS * 2);
    act(() => vi.advanceTimersByTime(HERO_TEXT_MS));
    expect(result.current.step).toBe(0);
    expect(result.current.isWelcome).toBe(false);
    act(() => vi.advanceTimersByTime(HERO_TEXT_MS));
    expect(result.current.step).toBe(1);
    expect(result.current.duration).toBe(HERO_TEXT_MS);
  });
  it("advances ordinary page steps after eight seconds", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useHeroCycle(4));
    act(() => vi.advanceTimersByTime(7999));
    expect(result.current.step).toBe(0);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.step).toBe(1);
  });
});

it("sets the company experience to five years", () => {
  expect(experienceYears).toBe(5);
});