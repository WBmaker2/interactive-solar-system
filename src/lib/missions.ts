import type {
  MissionDefinition,
  MissionEvaluationContext,
  MissionEvaluationResult,
  PlanetRecord,
} from "../types/solar-system";

const retryTemplates: Record<string, (planetName: string) => string> = {
  "fastest-planet": (name) =>
    `${name}의 공전 주기와 태양까지의 거리를 다시 비교해 보세요.`,
  "farthest-planet": (name) =>
    `${name}보다 태양에서 더 먼 궤도가 있는지 살펴보세요.`,
  "largest-planet": (name) => `${name}의 지름을 다른 행성과 다시 비교해 보세요.`,
  "earth-like-planet": (name) =>
    `${name}의 지름이 지구와 얼마나 차이 나는지 확인해 보세요.`,
};

export function evaluateMission(
  mission: MissionDefinition,
  context: MissionEvaluationContext,
): MissionEvaluationResult {
  const isComplete = context.selectedPlanetId === mission.targetPlanetId;

  return {
    isComplete,
    progress: isComplete ? 1 : 0,
  };
}

export function getMissionRetryFeedback(
  mission: MissionDefinition,
  planet: PlanetRecord,
) {
  if (mission.id === "earth-like-planet" && planet.id === "earth") {
    return "지구 자신이 아닌 행성들의 지름을 지구와 비교해 보세요.";
  }

  return (
    retryTemplates[mission.id]?.(planet.nameKo) ??
    "행성의 거리와 크기를 다시 비교해 보세요."
  );
}
