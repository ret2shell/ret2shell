import { describe, expect, it } from "vitest";
import { overlayManualPositions } from "./milestone-layout";

describe("manual milestone layout", () => {
  it("keeps the automatic result for a legacy game, with or without milestone nodes", () => {
    const challenge = { key: "c1" };
    const milestone = { key: "m1" };
    const noNodes = {};
    const onlyChallenges = { c1: { x: 120, y: 24 } };
    const withMilestone = { ...onlyChallenges, m1: { x: 480, y: 24 } };

    expect(overlayManualPositions(noNodes, [], {}, {})).toBe(noNodes);
    expect(overlayManualPositions(onlyChallenges, [challenge], {}, {})).toBe(onlyChallenges);
    expect(overlayManualPositions(withMilestone, [challenge, milestone], {}, {})).toBe(withMilestone);
  });

  it("overrides only explicitly placed visible nodes and prefers the draft", () => {
    const automatic = {
      c1: { x: 120, y: 24 },
      c2: { x: 120, y: 144 },
      c3: { x: 120, y: 264 },
      m1: { x: 480, y: 24 },
    };
    const nodes = [{ key: "c1" }, { key: "c2" }, { key: "c3", phantom: true }, { key: "m1" }];
    const saved = { c1: { x: 480, y: 48 }, c3: { x: 480, y: 72 }, m1: { x: 840, y: 24 } };
    const moved = { c1: { x: -240, y: -24 } };
    expect(overlayManualPositions(automatic, nodes, saved, moved)).toEqual({
      ...automatic,
      c1: moved.c1,
      m1: saved.m1,
    });
    expect(automatic.c1).toEqual({ x: 120, y: 24 });
  });
});
