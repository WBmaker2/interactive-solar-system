import { fireEvent, render, screen } from "@testing-library/react";

import MissionChip from "./MissionChip";

describe("MissionChip", () => {
  it("renders the active mission state", () => {
    render(
      <MissionChip
        label="가장 빠르게 공전하는 행성을 찾아보세요."
        hint="태양에 가장 가까운 행성을 먼저 떠올려 보세요."
      />
    );

    expect(screen.getByText("진행 중")).toBeInTheDocument();
    expect(screen.getByText("가장 빠르게 공전하는 행성을 찾아보세요.")).toHaveClass(
      "mission-chip__label"
    );
    expect(screen.getByText("힌트")).toBeInTheDocument();
    expect(screen.getByText("태양에 가장 가까운 행성을 먼저 떠올려 보세요.")).toHaveClass(
      "mission-chip__hint-text"
    );
  });

  it("renders the completed mission state", () => {
    const onAdvance = vi.fn();

    render(
      <MissionChip
        label="지구와 크기가 비슷한 행성을 찾아보세요."
        status="completed"
        explanation={{
          answer: "금성",
          reason: "금성은 지구 지름의 약 0.95배라서 크기가 매우 비슷해요.",
          caution: "크기가 비슷하다고 환경까지 비슷한 것은 아니에요.",
        }}
        secondsRemaining={10}
        onAdvance={onAdvance}
      />
    );

    expect(screen.getByText("완료")).toBeInTheDocument();
    expect(
      screen
        .getByText("지구와 크기가 비슷한 행성을 찾아보세요.")
        .closest(".mission-chip")
    ).toHaveClass("mission-chip--completed");
    expect(screen.getByText("정답")).toBeInTheDocument();
    expect(screen.getByText("왜 그럴까요?")).toBeInTheDocument();
    expect(screen.getByText("헷갈리기 쉬운 점")).toBeInTheDocument();
    expect(screen.getByText("금성")).toBeInTheDocument();
    expect(
      screen.getByText("금성은 지구 지름의 약 0.95배라서 크기가 매우 비슷해요.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("크기가 비슷하다고 환경까지 비슷한 것은 아니에요.")
    ).toBeInTheDocument();
    expect(screen.getByText("다음 미션까지 10초")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "바로 다음 미션" }));

    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it("replaces the hint with concise retry feedback", () => {
    render(
      <MissionChip
        label="가장 빠르게 공전하는 행성을 찾아보세요."
        hint="태양에 가장 가까운 행성을 먼저 떠올려 보세요."
        status="retry"
        retryFeedback="금성의 공전 주기와 태양까지의 거리를 다시 비교해 보세요."
      />,
    );

    expect(screen.getByText("다시 생각")).toBeInTheDocument();
    expect(
      screen.getByText("금성의 공전 주기와 태양까지의 거리를 다시 비교해 보세요."),
    ).toBeInTheDocument();
    expect(screen.queryByText("힌트")).not.toBeInTheDocument();
  });

  it("does not render the explanation while the mission is still active", () => {
    render(
      <MissionChip
        label="지구와 크기가 비슷한 행성을 찾아보세요."
        status="active"
        explanation={{
          answer: "금성",
          reason: "금성은 지구 지름의 약 0.95배라서 크기가 매우 비슷해요.",
          caution: "크기가 비슷하다고 환경까지 비슷한 것은 아니에요.",
        }}
      />
    );

    expect(screen.queryByText("정답")).not.toBeInTheDocument();
    expect(
      screen.queryByText("금성은 지구 지름의 약 0.95배라서 크기가 매우 비슷해요.")
    ).not.toBeInTheDocument();
  });
});
