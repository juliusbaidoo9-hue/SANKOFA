import { describe, expect, it } from "vitest";
import { shouldPlayStoryVideo } from "./story-video";

describe("shouldPlayStoryVideo", () => {
  it("plays the on-screen card's video once started", () => {
    expect(shouldPlayStoryVideo({ started: true, active: true, failed: false })).toBe(true);
  });

  it("pauses when the learner swipes away", () => {
    expect(shouldPlayStoryVideo({ started: true, active: false, failed: false })).toBe(false);
  });

  it("waits for a tap before starting (Data saver)", () => {
    expect(shouldPlayStoryVideo({ started: false, active: true, failed: false })).toBe(false);
  });

  it("plays after a tap outside the main feed", () => {
    expect(shouldPlayStoryVideo({ started: true, active: undefined, failed: false })).toBe(true);
  });

  it("never plays a video that failed to load", () => {
    expect(shouldPlayStoryVideo({ started: true, active: true, failed: true })).toBe(false);
  });
});
