import { render, screen } from "@testing-library/react";

import UpdateHistory from "./UpdateHistory";

describe("UpdateHistory", () => {
  it("renders an accessible native disclosure with the newest entry first", () => {
    const { container } = render(<UpdateHistory />);

    const disclosure = container.querySelector("details.update-history");
    const summary = disclosure?.querySelector("summary");
    const history = screen.getByRole("region", { name: "업데이트 내역" });
    const entries = screen.getAllByRole("listitem");

    expect(disclosure).toBeInTheDocument();
    expect(disclosure).not.toHaveAttribute("open");
    expect(summary).toHaveTextContent("업데이트 내역");
    expect(history).toContainElement(screen.getByRole("list"));
    expect(entries).toHaveLength(2);

    expect(entries[0]).toHaveTextContent("학습·모바일 개선");
    expect(entries[0]).toHaveTextContent("모바일 화면 겹침 개선");
    expect(entries[0]).toHaveTextContent("오답 피드백과 10초 자동 진행 안내");
    expect(entries[0]).toHaveTextContent("배속 기준점");
    expect(entries[0]).toHaveTextContent("Chromium/WebKit 검증 강화");
    expect(entries[0].querySelector("time")).toHaveAttribute("dateTime", "2026-07-12");
    expect(entries[0].querySelector("time")).toHaveTextContent("2026.07.12");

    expect(entries[1]).toHaveTextContent("첫 공개");
    expect(entries[1]).toHaveTextContent("태양계 공전 탐험");
    expect(entries[1]).toHaveTextContent("행성 정보");
    expect(entries[1]).toHaveTextContent("배속 조절");
    expect(entries[1].querySelector("time")).toHaveAttribute("dateTime", "2026-04-13");
    expect(entries[1].querySelector("time")).toHaveTextContent("2026.04.13");
  });
});
