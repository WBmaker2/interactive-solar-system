const updates = [
  {
    dateTime: "2026-07-12",
    date: "2026.07.12",
    label: "학습·모바일 개선",
    description:
      "모바일 화면 겹침 개선, 오답 피드백과 10초 자동 진행 안내, 배속 기준점, Chromium/WebKit 검증 강화.",
  },
  {
    dateTime: "2026-04-13",
    date: "2026.04.13",
    label: "첫 공개",
    description: "태양계 공전 탐험, 행성 정보, 배속 조절.",
  },
] as const;

export default function UpdateHistory() {
  return (
    <details className="update-history">
      <summary>업데이트 내역</summary>
      <section aria-label="업데이트 내역" className="update-history__panel">
        <ol className="update-history__list">
          {updates.map((update) => (
            <li key={update.dateTime} className="update-history__item">
              <article>
                <div className="update-history__meta">
                  <time dateTime={update.dateTime}>{update.date}</time>
                  <strong>{update.label}</strong>
                </div>
                <p>{update.description}</p>
              </article>
            </li>
          ))}
        </ol>
      </section>
    </details>
  );
}
