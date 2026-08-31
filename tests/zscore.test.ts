import { describe, expect, it } from "vitest";
import { rollingZScore } from "@/lib/quant/zScore";

describe("rollingZScore", () => {
  it("현재와 미래값을 기준창에 포함하지 않는다", () => {
    const base = [1, 2, 3, 4, 5, 6, 7];
    const changedFuture = [1, 2, 3, 4, 5, 6, 7, 9999];
    expect(rollingZScore(base, 5)).toEqual(rollingZScore(changedFuture, 5).slice(0, 7));
  });
});
