import { describe, it, expect, beforeEach } from "vitest";
import { SoundEngine, getSoundEngine, resetSoundEngine } from "@/lib/soundEngine";

/**
 * Task 2.4: SoundEngine unit tests.
 *
 * Web Audio API is not available in jsdom, so we test everything that
 * does NOT require AudioContext: construction, mute state, singleton
 * lifecycle, and the public API surface.
 *
 * Browser-level verification (sound actually plays) is recorded in
 * PROGRESS.md as observed evidence per the Playbook.
 */
describe("SoundEngine", () => {
  beforeEach(() => {
    resetSoundEngine();
  });

  it("constructs without throwing", () => {
    expect(() => new SoundEngine()).not.toThrow();
  });

  it("starts unmuted", () => {
    const engine = new SoundEngine();
    expect(engine.isMuted).toBe(false);
  });

  it("mute() sets isMuted to true", () => {
    const engine = new SoundEngine();
    engine.mute();
    expect(engine.isMuted).toBe(true);
  });

  it("unmute() sets isMuted back to false", () => {
    const engine = new SoundEngine();
    engine.mute();
    engine.unmute();
    expect(engine.isMuted).toBe(false);
  });

  it("stop() does not throw when called before init()", () => {
    const engine = new SoundEngine();
    expect(() => engine.stop()).not.toThrow();
  });

  it("tick() does not throw when called before init()", () => {
    const engine = new SoundEngine();
    expect(() => engine.tick()).not.toThrow();
  });

  it("dialSequence() resolves immediately when ctx is null (pre-init)", async () => {
    const engine = new SoundEngine();
    await expect(engine.dialSequence()).resolves.toBeUndefined();
  });

  it("handshake() resolves immediately when ctx is null (pre-init)", async () => {
    const engine = new SoundEngine();
    await expect(engine.handshake()).resolves.toBeUndefined();
  });

  it("playStartupSequence() resolves immediately when ctx is null (pre-init)", async () => {
    const engine = new SoundEngine();
    await expect(engine.playStartupSequence()).resolves.toBeUndefined();
  });
});

describe("getSoundEngine / resetSoundEngine singleton", () => {
  beforeEach(() => {
    resetSoundEngine();
  });

  it("getSoundEngine returns the same instance on repeated calls", () => {
    const a = getSoundEngine();
    const b = getSoundEngine();
    expect(a).toBe(b);
  });

  it("resetSoundEngine makes getSoundEngine return a new instance", () => {
    const a = getSoundEngine();
    resetSoundEngine();
    const b = getSoundEngine();
    expect(a).not.toBe(b);
  });

  it("getSoundEngine returns a SoundEngine instance", () => {
    expect(getSoundEngine()).toBeInstanceOf(SoundEngine);
  });
});
