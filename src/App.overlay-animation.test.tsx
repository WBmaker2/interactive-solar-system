import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { receivedCanvasProps } = vi.hoisted(() => ({
  receivedCanvasProps: [] as Array<{ isPlaying: boolean }>,
}));

vi.mock("./components/solar/SolarSystemCanvas", () => ({
  default: (props: { isPlaying: boolean }) => {
    receivedCanvasProps.push(props);
    return <div aria-label="태양계 궤도 시각화 모의값" />;
  },
}));

import App from "./App";

function latestCanvasProps() {
  const latestProps = receivedCanvasProps.at(-1);

  if (!latestProps) {
    throw new Error("SolarSystemCanvas props were not recorded.");
  }

  return latestProps;
}

describe("App overlay animation behavior", () => {
  beforeEach(() => {
    receivedCanvasProps.length = 0;
  });

  it("pauses canvas animation behind overlays and restores the playing preference", async () => {
    const user = userEvent.setup();

    render(<App />);

    expect(screen.getByLabelText("태양계 궤도 시각화 모의값")).toBeInTheDocument();
    expect(latestCanvasProps().isPlaying).toBe(true);

    await user.click(screen.getByRole("button", { name: "자전과 공전" }));
    expect(latestCanvasProps().isPlaying).toBe(false);

    await user.click(screen.getByRole("button", { name: "닫기" }));
    expect(latestCanvasProps().isPlaying).toBe(true);

    await user.click(screen.getByRole("button", { name: "비교 보기" }));
    expect(latestCanvasProps().isPlaying).toBe(false);

    await user.click(screen.getByRole("button", { name: "닫기" }));
    expect(latestCanvasProps().isPlaying).toBe(true);
  });
});
