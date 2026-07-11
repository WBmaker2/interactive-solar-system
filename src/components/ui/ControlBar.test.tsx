import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ControlBar from "./ControlBar";

describe("ControlBar", () => {
  it("shows playback, time, reset, and comparison controls", async () => {
    const user = userEvent.setup();
    const onTogglePlaying = vi.fn();
    const onSpeedChange = vi.fn();
    const onReset = vi.fn();
    const onOpenComparison = vi.fn();
    const onOpenMotionGuide = vi.fn();

    render(
      <ControlBar
        isPlaying={true}
        onOpenComparison={onOpenComparison}
        onOpenMotionGuide={onOpenMotionGuide}
        onReset={onReset}
        onSpeedChange={onSpeedChange}
        onTogglePlaying={onTogglePlaying}
        speedMultiplier={1}
      />
    );

    expect(screen.getByRole("slider", { name: "시간 빨리 감기" })).toHaveAttribute(
      "aria-valuetext",
      "x1"
    );
    expect(screen.getByRole("button", { name: "0.25배속으로 설정" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "1배속으로 설정" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: "10배속으로 설정" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "일시정지" }));
    await user.click(screen.getByRole("button", { name: "초기화" }));
    await user.click(screen.getByRole("button", { name: "비교 보기" }));
    await user.click(screen.getByRole("button", { name: "자전과 공전" }));
    await user.click(screen.getByRole("button", { name: "10배속으로 설정" }));
    expect(onSpeedChange).toHaveBeenCalledWith(10);
    fireEvent.change(screen.getByRole("slider", { name: "시간 빨리 감기" }), {
      target: { value: "11" },
    });

    expect(onTogglePlaying).toHaveBeenCalledTimes(1);
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(onOpenComparison).toHaveBeenCalledWith("size");
    expect(onOpenMotionGuide).toHaveBeenCalledTimes(1);
    expect(onSpeedChange).toHaveBeenCalledWith(10);
  });
});
