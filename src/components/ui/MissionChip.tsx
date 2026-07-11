import type { MissionCompletionExplanation } from "../../types/solar-system";

interface MissionChipProps {
  label: string;
  hint?: string;
  status?: "active" | "retry" | "completed";
  retryFeedback?: string;
  secondsRemaining?: number;
  onAdvance?: () => void;
  explanation?: MissionCompletionExplanation;
}

const statusLabels = {
  active: "진행 중",
  retry: "다시 생각",
  completed: "완료",
};

export default function MissionChip({
  label,
  hint,
  status = "active",
  retryFeedback,
  secondsRemaining,
  onAdvance,
  explanation,
}: MissionChipProps) {
  const showExplanation = status === "completed" && explanation;
  const showHint = status === "active" && hint;
  const showRetryFeedback = status === "retry" && retryFeedback;
  const showAdvance = status === "completed" && secondsRemaining !== undefined && onAdvance;

  return (
    <div className={`mission-chip mission-chip--${status}`}>
      <span className="mission-chip__status">{statusLabels[status]}</span>
      <span className="mission-chip__label">{label}</span>

      {showHint ? (
        <p className="mission-chip__hint">
          <span className="mission-chip__hint-label">힌트</span>
          <span className="mission-chip__hint-text">{hint}</span>
        </p>
      ) : null}

      {showRetryFeedback ? (
        <p className="mission-chip__hint mission-chip__retry-feedback">
          <span className="mission-chip__hint-text">{retryFeedback}</span>
        </p>
      ) : null}

      {showExplanation ? (
        <dl className="mission-chip__explanation" aria-label="미션 정답 설명">
          <div className="mission-chip__explanation-row">
            <dt className="mission-chip__explanation-term">정답</dt>
            <dd className="mission-chip__explanation-detail">{explanation.answer}</dd>
          </div>
          <div className="mission-chip__explanation-row">
            <dt className="mission-chip__explanation-term">왜 그럴까요?</dt>
            <dd className="mission-chip__explanation-detail">{explanation.reason}</dd>
          </div>
          <div className="mission-chip__explanation-row">
            <dt className="mission-chip__explanation-term">헷갈리기 쉬운 점</dt>
            <dd className="mission-chip__explanation-detail">{explanation.caution}</dd>
          </div>
        </dl>
      ) : null}

      {showAdvance ? (
        <div className="mission-chip__advance">
          <span>다음 미션까지 {secondsRemaining}초</span>
          <button type="button" onClick={onAdvance}>
            바로 다음 미션
          </button>
        </div>
      ) : null}
    </div>
  );
}
