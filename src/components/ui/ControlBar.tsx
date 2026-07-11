import type { ComparisonMode } from "../../types/solar-system";
import {
  formatSpeedMultiplier,
  getSpeedMultiplierFromSliderValue,
  getSpeedSliderValue,
  speedOptions,
} from "../../lib/speed-options";

interface ControlBarProps {
  isPlaying: boolean;
  speedMultiplier: number;
  onTogglePlaying: () => void;
  onSpeedChange: (speedMultiplier: number) => void;
  onReset: () => void;
  onOpenComparison: (mode: ComparisonMode) => void;
  onOpenMotionGuide: () => void;
}

const speedAnchors = [0.25, 1, 10] as const;

export default function ControlBar({
  isPlaying,
  speedMultiplier,
  onTogglePlaying,
  onSpeedChange,
  onReset,
  onOpenComparison,
  onOpenMotionGuide,
}: ControlBarProps) {
  const sliderValue = getSpeedSliderValue(speedMultiplier);

  return (
    <footer className="control-bar" aria-label="태양계 조작 바">
      <div className="control-bar__actions">
        <button
          type="button"
          className="control-bar__button control-bar__button--primary"
          onClick={onTogglePlaying}
        >
          {isPlaying ? "일시정지" : "재생"}
        </button>

        <button
          type="button"
          className="control-bar__button"
          onClick={onReset}
        >
          초기화
        </button>

        <button
          type="button"
          className="control-bar__button"
          onClick={() => onOpenComparison("size")}
        >
          비교 보기
        </button>

        <button
          type="button"
          className="control-bar__button"
          onClick={onOpenMotionGuide}
        >
          자전과 공전
        </button>
      </div>

      <div className="speed-control">
        <label className="speed-control__label" htmlFor="time-speed">
          시간 빨리 감기
        </label>
        <span className="speed-control__value">
          {formatSpeedMultiplier(speedMultiplier)}
        </span>
        <input
          id="time-speed"
          aria-label="시간 빨리 감기"
          aria-valuetext={formatSpeedMultiplier(speedMultiplier)}
          className="speed-control__input"
          min="0"
          max={String(speedOptions.length - 1)}
          step="1"
          type="range"
          value={sliderValue}
          onChange={(event) =>
            onSpeedChange(getSpeedMultiplierFromSliderValue(Number(event.currentTarget.value)))
          }
        />
        <span className="speed-control__anchors" aria-label="빠른 속도 선택">
          {speedAnchors.map((speed) => (
            <button
              key={speed}
              type="button"
              aria-label={`${speed}배속으로 설정`}
              aria-pressed={speedMultiplier === speed}
              className="speed-control__anchor"
              onClick={() => onSpeedChange(speed)}
            >
              {formatSpeedMultiplier(speed)}
            </button>
          ))}
        </span>
      </div>
    </footer>
  );
}
