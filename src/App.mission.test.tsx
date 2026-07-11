import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { missions } from "./data/missions";
import { planets } from "./data/planets";
import type { ComparisonMode } from "./types/solar-system";

const mockUseSolarSystemApp = vi.fn();

vi.mock("./hooks/useSolarSystemApp", () => ({
  useSolarSystemApp: () => mockUseSolarSystemApp(),
}));

import App from "./App";

function createHookState(overrides: Partial<ReturnType<typeof mockUseSolarSystemApp>> = {}) {
  return {
    planets,
    selectedPlanetId: null,
    isPlaying: true,
    speedMultiplier: 1,
    currentMission: missions[0],
    isCurrentMissionComplete: false,
    missionRetryFeedback: null,
    missionSecondsRemaining: null,
    comparisonMode: "size" as ComparisonMode,
    isComparisonOpen: false,
    sceneResetVersion: 0,
    selectPlanet: vi.fn(),
    advanceMission: vi.fn(),
    togglePlaying: vi.fn(),
    setSpeedMultiplier: vi.fn(),
    resetScene: vi.fn(),
    openComparison: vi.fn(),
    closeComparison: vi.fn(),
    ...overrides,
  };
}

describe("App mission strip", () => {
  beforeEach(() => {
    mockUseSolarSystemApp.mockReset();
    mockUseSolarSystemApp.mockReturnValue(createHookState());
  });

  it("shows the completed status for the current mission", () => {
    const advanceMission = vi.fn();

    mockUseSolarSystemApp.mockReturnValue(
      createHookState({
        currentMission: missions[0],
        isCurrentMissionComplete: true,
        missionSecondsRemaining: 10,
        advanceMission,
      }),
    );

    render(<App />);

    expect(screen.getByLabelText("오늘의 미션")).not.toHaveAttribute("aria-live");
    expect(screen.getByLabelText("오늘의 미션")).not.toHaveAttribute("aria-atomic");
    expect(screen.getByText("완료")).toBeInTheDocument();
    expect(screen.getByText(missions[0].prompt)).toBeInTheDocument();
    expect(screen.getByText("정답")).toBeInTheDocument();
    expect(screen.getByText("왜 그럴까요?")).toBeInTheDocument();
    expect(screen.getByText("헷갈리기 쉬운 점")).toBeInTheDocument();
    const explanation = screen.getByLabelText("미션 정답 설명");
    expect(within(explanation).getByText(missions[0].completionExplanation.answer)).toBeInTheDocument();
    expect(within(explanation).getByText(missions[0].completionExplanation.reason)).toBeInTheDocument();
    expect(within(explanation).getByText(missions[0].completionExplanation.caution)).toBeInTheDocument();
    expect(screen.getByText("다음 미션까지 10초")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "바로 다음 미션" }));

    expect(advanceMission).toHaveBeenCalledTimes(1);
  });

  it("keeps the visible countdown outside the mission state live region", () => {
    mockUseSolarSystemApp.mockReturnValue(
      createHookState({
        currentMission: missions[0],
        isCurrentMissionComplete: true,
        missionSecondsRemaining: 10,
      }),
    );

    render(<App />);

    const missionStrip = screen.getByLabelText("오늘의 미션");
    const countdown = screen.getByText("다음 미션까지 10초");
    const announcement = screen.getByLabelText("미션 상태 알림");

    expect(missionStrip).toContainElement(countdown);
    expect(announcement).toHaveAttribute("aria-live", "polite");
    expect(announcement).toHaveAttribute("aria-atomic", "true");
    expect(announcement).not.toContainElement(countdown);
  });

  it("does not change the mission announcement on countdown ticks", () => {
    mockUseSolarSystemApp.mockReturnValue(
      createHookState({
        currentMission: missions[0],
        isCurrentMissionComplete: true,
        missionSecondsRemaining: 10,
      }),
    );

    const { rerender } = render(<App />);
    const announcement = screen.getByLabelText("미션 상태 알림");
    const announcementBeforeTick = announcement.textContent;

    mockUseSolarSystemApp.mockReturnValue(
      createHookState({
        currentMission: missions[0],
        isCurrentMissionComplete: true,
        missionSecondsRemaining: 9,
      }),
    );
    rerender(<App />);

    expect(screen.getByText("다음 미션까지 9초")).toBeInTheDocument();
    expect(screen.getByLabelText("미션 상태 알림")).toHaveTextContent(announcementBeforeTick ?? "");
  });

  it("wires retry feedback to the mission strip instead of the normal hint", () => {
    mockUseSolarSystemApp.mockReturnValue(
      createHookState({
        currentMission: missions[0],
        missionRetryFeedback: "금성의 공전 주기와 태양까지의 거리를 다시 비교해 보세요.",
      }),
    );

    render(<App />);

    expect(screen.getByText("다시 생각")).toBeInTheDocument();
    expect(
      screen.getByText("금성의 공전 주기와 태양까지의 거리를 다시 비교해 보세요."),
    ).toBeInTheDocument();
    expect(screen.queryByText("힌트")).not.toBeInTheDocument();
  });

  it("shows the all-clear message when no mission is left", () => {
    mockUseSolarSystemApp.mockReturnValue(
      createHookState({
        currentMission: null,
        isCurrentMissionComplete: false,
      }),
    );

    render(<App />);

    expect(
      within(screen.getByLabelText("오늘의 미션")).getByText("모든 미션을 완료했어요."),
    ).toBeInTheDocument();
    expect(screen.queryByText("진행 중")).not.toBeInTheDocument();
    expect(screen.queryByText("완료")).not.toBeInTheDocument();
  });

  it("keeps the explanation hidden while the mission is still active", () => {
    mockUseSolarSystemApp.mockReturnValue(
      createHookState({
        currentMission: missions[3],
        isCurrentMissionComplete: false,
      }),
    );

    render(<App />);

    expect(screen.getByText("진행 중")).toBeInTheDocument();
    expect(screen.getByText(missions[3].prompt)).toBeInTheDocument();
    expect(screen.queryByText("정답")).not.toBeInTheDocument();
  });
});
