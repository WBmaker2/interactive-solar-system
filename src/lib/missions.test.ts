import { describe, expect, it } from "vitest";

import { missions } from "../data/missions";
import { planets } from "../data/planets";
import { evaluateMission, getMissionRetryFeedback } from "./missions";

describe("evaluateMission", () => {
  it("keeps the fastest-planet mission complete when Mercury is selected", () => {
    expect(evaluateMission(missions[0], { selectedPlanetId: "mercury" })).toEqual({
      isComplete: true,
      progress: 1,
    });
  });

  it("keeps the farthest-planet mission complete when Neptune is selected", () => {
    expect(evaluateMission(missions[1], { selectedPlanetId: "neptune" })).toEqual({
      isComplete: true,
      progress: 1,
    });
  });

  it("keeps the largest-planet mission complete when Jupiter is selected", () => {
    expect(evaluateMission(missions[2], { selectedPlanetId: "jupiter" })).toEqual({
      isComplete: true,
      progress: 1,
    });
  });

  it("keeps the earth-like mission complete when Venus is selected", () => {
    expect(evaluateMission(missions[3], { selectedPlanetId: "venus" })).toEqual({
      isComplete: true,
      progress: 1,
    });
  });

  it("reports incomplete progress when the selected planet does not match", () => {
    expect(evaluateMission(missions[0], { selectedPlanetId: "venus" })).toEqual({
      isComplete: false,
      progress: 0,
    });
  });
});

describe("getMissionRetryFeedback", () => {
  it("guides a wrong fastest-planet selection without naming the answer", () => {
    const venus = planets.find((planet) => planet.id === "venus");

    expect(venus).toBeDefined();
    expect(getMissionRetryFeedback(missions[0], venus!)).toBe(
      "금성의 공전 주기와 태양까지의 거리를 다시 비교해 보세요.",
    );
  });

  it("guides a wrong largest-planet selection without naming the answer", () => {
    const earth = planets.find((planet) => planet.id === "earth");

    expect(earth).toBeDefined();
    expect(getMissionRetryFeedback(missions[2], earth!)).toBe(
      "지구의 지름을 다른 행성과 다시 비교해 보세요.",
    );
  });

  it("guides an Earth selection in the earth-like mission without revealing Venus", () => {
    const earth = planets.find((planet) => planet.id === "earth");

    expect(earth).toBeDefined();
    expect(getMissionRetryFeedback(missions[3], earth!)).toBe(
      "지구 자신이 아닌 행성들의 지름을 지구와 비교해 보세요.",
    );
  });
});
