import { useEffect, useState } from "react";

import { missions } from "../data/missions";
import { planets } from "../data/planets";
import { evaluateMission, getMissionRetryFeedback } from "../lib/missions";
import { defaultSpeedMultiplier } from "../lib/speed-options";
import type { ComparisonMode, PlanetId } from "../types/solar-system";

function createInitialMissionProgress() {
  return {
    currentMissionIndex: 0,
    completedMissionIds: [] as string[],
  };
}

const missionAutoAdvanceDelayMs = 10_000;

export function useSolarSystemApp() {
  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(defaultSpeedMultiplier);
  const [selectedPlanetId, setSelectedPlanetId] = useState<PlanetId | null>(null);
  const [comparisonMode, setComparisonMode] = useState<ComparisonMode>("size");
  const [isComparisonOpen, setIsComparisonOpen] = useState(false);
  const [missionProgress, setMissionProgress] = useState(createInitialMissionProgress);
  const [missionRetryFeedback, setMissionRetryFeedback] = useState<string | null>(null);
  const [missionSecondsRemaining, setMissionSecondsRemaining] = useState<number | null>(null);
  const [sceneResetVersion, setSceneResetVersion] = useState(0);
  const currentMission = missions[missionProgress.currentMissionIndex] ?? null;
  const isCurrentMissionComplete = currentMission
    ? missionProgress.completedMissionIds.includes(currentMission.id)
    : false;

  useEffect(() => {
    setMissionRetryFeedback(null);
    setMissionSecondsRemaining(null);

    if (currentMission === null || !isCurrentMissionComplete) {
      return;
    }

    const completedMissionId = currentMission.id;
    setMissionSecondsRemaining(10);
    const intervalId = window.setInterval(() => {
      setMissionSecondsRemaining((currentSecondsRemaining) => {
        if (currentSecondsRemaining === null) {
          return currentSecondsRemaining;
        }

        const nextSecondsRemaining = currentSecondsRemaining - 1;

        if (nextSecondsRemaining > 0) {
          return nextSecondsRemaining;
        }

        setMissionProgress((currentProgress) => {
          const missionAtCurrentIndex = missions[currentProgress.currentMissionIndex] ?? null;

          if (
            missionAtCurrentIndex === null ||
            missionAtCurrentIndex.id !== completedMissionId ||
            !currentProgress.completedMissionIds.includes(completedMissionId)
          ) {
            return currentProgress;
          }

          return {
            ...currentProgress,
            currentMissionIndex: Math.min(currentProgress.currentMissionIndex + 1, missions.length),
          };
        });

        return 0;
      });
    }, missionAutoAdvanceDelayMs / 10);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [currentMission, isCurrentMissionComplete]);

  const selectPlanet = (planetId: PlanetId | null) => {
    setSelectedPlanetId(planetId);

    if (planetId === null) {
      return;
    }

    const selectedPlanet = planets.find((planet) => planet.id === planetId) ?? null;

    if (currentMission === null || isCurrentMissionComplete || selectedPlanet === null) {
      return;
    }

    const evaluation = evaluateMission(currentMission, { selectedPlanetId: planetId });

    if (!evaluation.isComplete) {
      setMissionRetryFeedback(getMissionRetryFeedback(currentMission, selectedPlanet));
      return;
    }

    setMissionRetryFeedback(null);

    setMissionProgress((currentProgress) => {
      const mission = missions[currentProgress.currentMissionIndex] ?? null;

      if (mission === null) {
        return currentProgress;
      }

      if (currentProgress.completedMissionIds.includes(mission.id)) {
        return currentProgress;
      }

      if (mission.id !== currentMission.id) {
        return currentProgress;
      }

      return {
        ...currentProgress,
        completedMissionIds: [...currentProgress.completedMissionIds, mission.id],
      };
    });
  };

  const advanceMission = () => {
    if (currentMission === null || !isCurrentMissionComplete) {
      return;
    }

    const completedMissionId = currentMission.id;
    setMissionRetryFeedback(null);
    setMissionSecondsRemaining(null);
    setMissionProgress((currentProgress) => {
      const missionAtCurrentIndex = missions[currentProgress.currentMissionIndex] ?? null;

      if (
        missionAtCurrentIndex === null ||
        missionAtCurrentIndex.id !== completedMissionId ||
        !currentProgress.completedMissionIds.includes(completedMissionId)
      ) {
        return currentProgress;
      }

      return {
        ...currentProgress,
        currentMissionIndex: Math.min(currentProgress.currentMissionIndex + 1, missions.length),
      };
    });
  };

  const togglePlaying = () => {
    setIsPlaying((value) => !value);
  };

  const resetScene = () => {
    setSelectedPlanetId(null);
    setComparisonMode("size");
    setIsComparisonOpen(false);
    setIsPlaying(true);
    setSpeedMultiplier(defaultSpeedMultiplier);
    setMissionProgress(createInitialMissionProgress());
    setMissionRetryFeedback(null);
    setMissionSecondsRemaining(null);
    setSceneResetVersion((version) => version + 1);
  };

  const openComparison = (mode: ComparisonMode) => {
    setComparisonMode(mode);
    setIsComparisonOpen(true);
  };

  const closeComparison = () => {
    setIsComparisonOpen(false);
  };

  return {
    planets,
    missions,
    isPlaying,
    speedMultiplier,
    selectedPlanetId,
    comparisonMode,
    isComparisonOpen,
    currentMission,
    currentMissionIndex: missionProgress.currentMissionIndex,
    completedMissionIds: missionProgress.completedMissionIds,
    isCurrentMissionComplete,
    missionRetryFeedback,
    missionSecondsRemaining,
    sceneResetVersion,
    selectPlanet,
    advanceMission,
    togglePlaying,
    setSpeedMultiplier,
    resetScene,
    openComparison,
    closeComparison,
  };
}
