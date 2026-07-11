# Priority Quality and UI Improvements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 모바일 화면 겹침과 짧은 화면 잘림을 제거하고, 개발 도구 보안·애니메이션 효율·미션 피드백·배속 조작성을 우선순위대로 개선한다.

**Architecture:** 기존 React/Vite 구조와 단일 상태 훅을 유지한다. 반응형 안전성은 CSS와 실제 브라우저 좌표 검증으로 보장하고, 학습 상태는 `useSolarSystemApp`에서 일관되게 관리하며 표현 컴포넌트에는 필요한 값과 콜백만 전달한다. 각 작업은 자체 테스트와 커밋을 가진 독립 배포 가능 단위로 완성한다.

**Tech Stack:** React 18, TypeScript, Vite, Vitest, Testing Library, Playwright Chromium/WebKit, Remotion, GitHub Actions

## Global Constraints

- 메인 공전 화면의 모바일 최소 높이와 기존 `56vh` 기본 높이를 줄이지 않는다.
- 한 화면에 설명 문구를 과하게 추가하지 않고, 오답 안내와 자동 진행 안내는 각각 한 문장으로 제한한다.
- 공전 배속의 허용 목록은 `0.25, 0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10`을 유지하고 초기값은 `1`을 유지한다.
- 미션 정답 설명은 완료 후 정확히 10초 동안 유지한 뒤 자동으로 다음 미션으로 이동한다.
- 오답 피드백은 정답 행성 이름을 직접 공개하지 않는다.
- GitHub Pages 기본 경로 `/interactive-solar-system/`와 외부 `PLAYWRIGHT_BASE_URL` 검증을 모두 유지한다.
- 행성 사진, NASA 출처 링크, Remotion으로 렌더링한 지구 자전 영상 파일은 변경하지 않는다.
- 전체 품질 게이트는 단위 테스트, TypeScript 검사, 프로덕션 빌드, Chromium E2E, WebKit 모바일 E2E를 포함한다.
- `npm audit --audit-level=low` 결과는 취약점 0건이어야 한다.

---

### Task 1: Mobile Layout Safety and Cross-Browser Coverage

**Files:**
- Modify: `src/styles/app.css`
- Modify: `src/App.tsx`
- Create: `tests/e2e/mobile-layout.spec.ts`
- Modify: `playwright.config.ts`
- Modify: `.github/workflows/deploy.yml`

**Interfaces:**
- Consumes: `.mobile-info-sheet`, `.control-bar`, `.scene-stage__planet-controls`, `.motion-guide__panel`, `.motion-guide__header`
- Produces: 행성 조작 버튼, 조작 바, 정보 시트가 순서대로 이어지는 모바일 일반 문서 흐름과 `chromium-mobile` 및 `webkit-mobile` Playwright 프로젝트

- [ ] **Step 1: Write the failing mobile geometry tests**

Create `tests/e2e/mobile-layout.spec.ts` with browser-level assertions that inspect the unchanged product DOM order and compare real document coordinates. Tests must not append, remove, or otherwise mutate product layout:

```ts
import { expect, test, type Locator } from "@playwright/test";

const appEntryPath = "./";

async function expectBefore(first: Locator, second: Locator) {
  const [firstBox, secondBox] = await Promise.all([
    first.boundingBox(),
    second.boundingBox(),
  ]);

  expect(firstBox).not.toBeNull();
  expect(secondBox).not.toBeNull();
  expect(firstBox!.y + firstBox!.height).toBeLessThanOrEqual(secondBox!.y + 1);
}

test.describe("mobile layout safety", () => {
  test("keeps planet controls, the control bar, and the info sheet in non-overlapping document flow", async ({ page }) => {
    await page.goto(appEntryPath);

    const planetControls = page.locator(".scene-stage__planet-controls");
    const infoSheet = page.getByRole("complementary", { name: "행성 정보 바텀 시트" });
    const controlBar = page.getByRole("contentinfo", { name: "태양계 조작 바" });

    await expectBefore(planetControls, controlBar);
    await expectBefore(controlBar, infoSheet);
  });

  test("keeps the motion guide inside a 320 by 568 viewport and scrollable", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(appEntryPath);
    await page.getByRole("button", { name: "자전과 공전" }).click();

    const panel = page.locator(".motion-guide__panel");
    const panelBox = await panel.boundingBox();
    expect(panelBox).not.toBeNull();
    expect(panelBox!.y).toBeGreaterThanOrEqual(0);
    expect(panelBox!.y + panelBox!.height).toBeLessThanOrEqual(568);
    await expect(page.getByRole("button", { name: "닫기" })).toBeVisible();

    const dimensions = await panel.evaluate((element) => ({
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight,
    }));
    expect(dimensions.scrollHeight).toBeGreaterThan(dimensions.clientHeight);
  });
});
```

- [ ] **Step 2: Run the new tests to verify the current layout fails**

Run: `npx playwright test tests/e2e/mobile-layout.spec.ts --project=chromium-mobile`

Expected: FAIL because the current product DOM places the information sheet before the control bar, while the corrected mobile reading order requires controls before information.

- [ ] **Step 3: Use safe normal document flow and constrain the dialog**

In the `@media (max-width: 699px)` block of `src/styles/app.css`, replace fixed overlap compensation with these binding declarations while preserving the existing scene minimum heights:

```css
.app-shell {
  padding-bottom: 1.5rem;
}

.scene-column {
  padding-bottom: 0;
}

.mobile-info-sheet {
  position: relative;
  inset: auto;
  z-index: 10;
  display: block;
  margin-top: 0.75rem;
  padding: 0;
  pointer-events: auto;
}

.mobile-info-sheet::before {
  display: none;
}

.mobile-info-sheet__content,
.mobile-info-sheet[data-open="true"] .mobile-info-sheet__content {
  max-height: none;
  overflow: visible;
  border-radius: 1.35rem;
  transform: none;
}

.control-bar {
  margin-top: 0.75rem;
  padding: 0.9rem 1rem;
}

.motion-guide__panel {
  width: 100%;
  max-height: calc(100dvh - 1rem);
  overflow-y: auto;
  overscroll-behavior: contain;
  border-radius: 1.25rem 1.25rem 0 0;
}

.motion-guide__header {
  position: sticky;
  top: 0;
  z-index: 2;
  padding-bottom: 0.75rem;
  background: #0b1220;
}
```

Move `<ControlBar />` before `<MobileInfoSheet />` in `App` so the mobile sequence is orbit scene and planet controls, control bar, then selected-planet information. Desktop appearance remains unchanged because the mobile information sheet is hidden there. Sticky positioning is intentionally removed: as the final product-flow child it had no valid production scroll runway, and adding a test-only runway produced a false positive. A sticky overlay could also obscure the planet information that follows the controls, so normal non-overlapping document flow is the safer user-level contract.

- [ ] **Step 4: Add separate mobile Chromium and WebKit projects**

Update `playwright.config.ts` so the existing desktop suite remains Chromium-only and the new geometry suite runs in both mobile engines:

```ts
projects: [
  {
    name: "chromium",
    testIgnore: /mobile-layout\.spec\.ts/,
    use: {
      ...devices["Desktop Chrome"],
      viewport: { width: 1440, height: 1024 },
    },
  },
  {
    name: "chromium-mobile",
    testMatch: /mobile-layout\.spec\.ts/,
    use: devices["iPhone 13"],
  },
  {
    name: "webkit-mobile",
    testMatch: /mobile-layout\.spec\.ts/,
    use: devices["iPhone 13"],
  },
],
```

- [ ] **Step 5: Install both CI browsers**

In both browser installation steps of `.github/workflows/deploy.yml`, use:

```yaml
- name: Install Playwright browsers
  run: npx playwright install --with-deps chromium webkit
```

- [ ] **Step 6: Verify the responsive suite**

Run: `npx playwright install webkit`

Run: `npm run build && npx playwright test`

Expected: the existing 3 Chromium scenarios and both new mobile scenarios in Chromium and WebKit pass with no overlap or viewport overflow.

- [ ] **Step 7: Commit**

```bash
git add src/styles/app.css tests/e2e/mobile-layout.spec.ts playwright.config.ts .github/workflows/deploy.yml
git commit -m "fix: prevent mobile learning controls from overlapping"
```

### Task 2: Secure Development Toolchain

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`

**Interfaces:**
- Consumes: existing npm scripts and Node 24 GitHub Actions runtime
- Produces: Vite `8.1.4`, `@vitejs/plugin-react` `6.0.3`, Vitest `4.1.10`, jsdom `29.1.1`, Remotion and `@remotion/cli` `4.0.488`

- [ ] **Step 1: Record the failing security gate**

Run: `npm audit --audit-level=low`

Expected: FAIL with 13 vulnerabilities, including the current Vite/Vitest and Remotion dependency chains.

- [ ] **Step 2: Upgrade the toolchain with a writable temporary npm cache**

Run:

```bash
npm_config_cache=/tmp/interactive-solar-system-npm-cache npm install --save-dev vite@8.1.4 @vitejs/plugin-react@6.0.3 vitest@4.1.10 jsdom@29.1.1 remotion@4.0.488 @remotion/cli@4.0.488
```

Add the compatible Node floor to `package.json`:

```json
"engines": {
  "node": ">=20.19.0"
}
```

- [ ] **Step 3: Verify tests and Remotion composition discovery after the major Vite/Vitest update**

Run: `npm run typecheck:test`

Run: `npm run test -- --run`

Run: `npm run build`

Run: `npx remotion compositions remotion/earth-rotation/Root.tsx`

Expected: all unit tests pass, the production bundle builds, and `EarthRotationLoop` is listed without rewriting media files.

- [ ] **Step 4: Verify the full security gate**

Run: `npm audit --audit-level=low`

Expected: PASS with `found 0 vulnerabilities`.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: update vulnerable development tooling"
```

### Task 3: Pause Canvas Rendering Behind Overlays

**Files:**
- Modify: `src/App.tsx`
- Create: `src/App.overlay-animation.test.tsx`

**Interfaces:**
- Consumes: `isPlaying`, `isComparisonOpen`, `isMotionGuideOpen`
- Produces: `shouldAnimateScene: boolean` passed to `SolarSystemCanvas.isPlaying`

- [ ] **Step 1: Write a failing prop-level behavior test**

Create `src/App.overlay-animation.test.tsx` using a hoisted canvas spy. Assert this sequence:

```ts
expect(latestCanvasProps().isPlaying).toBe(true);
await user.click(screen.getByRole("button", { name: "자전과 공전" }));
expect(latestCanvasProps().isPlaying).toBe(false);
await user.click(screen.getByRole("button", { name: "닫기" }));
expect(latestCanvasProps().isPlaying).toBe(true);
await user.click(screen.getByRole("button", { name: "비교 보기" }));
expect(latestCanvasProps().isPlaying).toBe(false);
```

The mock must render an element with `aria-label="태양계 궤도 시각화 모의값"` and retain every props object received by the mocked `SolarSystemCanvas`.

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `npm run test -- --run src/App.overlay-animation.test.tsx`

Expected: FAIL because the canvas still receives `isPlaying=true` while an overlay is open.

- [ ] **Step 3: Pass effective playback state to the canvas**

In `src/App.tsx`, derive and use:

```ts
const isOverlayOpen = isComparisonOpen || isMotionGuideOpen;
const shouldAnimateScene = isPlaying && !isOverlayOpen;
```

```tsx
<SolarSystemCanvas
  onPlanetSelect={selectPlanet}
  isPlaying={shouldAnimateScene}
  planets={planets}
  selectedPlanetId={selectedPlanetId}
  sceneResetVersion={sceneResetVersion}
  speedMultiplier={speedMultiplier}
/>
```

Do not mutate the user's `isPlaying` preference when opening or closing an overlay.

- [ ] **Step 4: Verify behavior and regression tests**

Run: `npm run test -- --run src/App.overlay-animation.test.tsx src/App.render-behavior.test.tsx src/App.test.tsx`

Expected: PASS, including restoration of animation after closing the overlay.

- [ ] **Step 5: Commit**

```bash
git add src/App.tsx src/App.overlay-animation.test.tsx
git commit -m "perf: pause orbital canvas behind overlays"
```

### Task 4: Formative Mission Feedback and Visible Auto-Advance

**Files:**
- Modify: `src/lib/missions.ts`
- Modify: `src/lib/missions.test.ts`
- Modify: `src/hooks/useSolarSystemApp.ts`
- Modify: `src/hooks/useSolarSystemApp.test.tsx`
- Modify: `src/components/ui/MissionChip.tsx`
- Modify: `src/components/ui/MissionChip.test.tsx`
- Modify: `src/App.tsx`
- Modify: `src/App.mission.test.tsx`
- Modify: `src/styles/app.css`

**Interfaces:**
- Consumes: `MissionDefinition`, selected `PlanetRecord`, existing 10,000ms completion window
- Produces: `getMissionRetryFeedback(mission, planet): string`, `missionRetryFeedback: string | null`, `missionSecondsRemaining: number | null`, `advanceMission(): void`, MissionChip status `active | retry | completed`

- [ ] **Step 1: Write failing mission feedback tests**

Add focused tests to `src/lib/missions.test.ts` that require these exact non-answer-revealing messages:

```ts
expect(getMissionRetryFeedback(missions[0], venus)).toBe(
  "금성의 공전 주기와 태양까지의 거리를 다시 비교해 보세요."
);
expect(getMissionRetryFeedback(missions[2], earth)).toBe(
  "지구의 지름을 다른 행성과 다시 비교해 보세요."
);
```

Add hook tests that require an incorrect selection to expose feedback without advancing, a correct selection to set `missionSecondsRemaining` to `10`, one-second timer ticks to reduce it to `9`, and `advanceMission()` to move immediately only after completion.

- [ ] **Step 2: Run the focused domain and hook tests to verify they fail**

Run: `npm run test -- --run src/lib/missions.test.ts src/hooks/useSolarSystemApp.test.tsx`

Expected: FAIL because retry feedback, countdown state, and manual advancement do not exist.

- [ ] **Step 3: Add concise mission-specific retry guidance**

Implement `getMissionRetryFeedback` in `src/lib/missions.ts` with these templates, substituting the selected Korean planet name:

```ts
const retryTemplates: Record<string, (planetName: string) => string> = {
  "fastest-planet": (name) => `${name}의 공전 주기와 태양까지의 거리를 다시 비교해 보세요.`,
  "farthest-planet": (name) => `${name}보다 태양에서 더 먼 궤도가 있는지 살펴보세요.`,
  "largest-planet": (name) => `${name}의 지름을 다른 행성과 다시 비교해 보세요.`,
  "earth-like-planet": (name) => `${name}의 지름이 지구와 얼마나 차이 나는지 확인해 보세요.`,
};
```

Fall back to `"행성의 거리와 크기를 다시 비교해 보세요."` only when a future mission has no template.

- [ ] **Step 4: Replace the opaque timeout with observable countdown state**

In `useSolarSystemApp`, keep the 10-second duration but expose:

```ts
const [missionRetryFeedback, setMissionRetryFeedback] = useState<string | null>(null);
const [missionSecondsRemaining, setMissionSecondsRemaining] = useState<number | null>(null);
```

On an incorrect answer, set one retry sentence and preserve the mission index. On a correct answer, clear retry feedback and mark completion. During completion, initialize the countdown to `10`, decrement once per second, and advance at `0`. Implement `advanceMission()` so it advances only if the current mission is completed; reset and mission changes must clear timers and feedback.

- [ ] **Step 5: Write failing MissionChip and App presentation tests**

Require `MissionChip` to render `다시 생각` plus the retry sentence for `status="retry"`. Require completed state to render `다음 미션까지 10초` and a `바로 다음 미션` button that invokes `onAdvance` once. In `App.mission.test.tsx`, verify the hook values are wired to those elements.

Run: `npm run test -- --run src/components/ui/MissionChip.test.tsx src/App.mission.test.tsx`

Expected: FAIL before the presentation props are implemented.

- [ ] **Step 6: Implement the compact presentation**

Extend `MissionChipProps` with:

```ts
status?: "active" | "retry" | "completed";
retryFeedback?: string;
secondsRemaining?: number;
onAdvance?: () => void;
```

The retry state replaces the normal hint with one sentence. The completed state keeps the existing explanation and adds only this compact footer:

```tsx
<div className="mission-chip__advance">
  <span>다음 미션까지 {secondsRemaining}초</span>
  <button type="button" onClick={onAdvance}>바로 다음 미션</button>
</div>
```

Style `.mission-chip--retry` with an amber border distinct from completion, and style `.mission-chip__advance` as a wrapping one-line footer so the mission strip does not become substantially taller.

- [ ] **Step 7: Verify the complete mission flow**

Run: `npm run test -- --run src/lib/missions.test.ts src/hooks/useSolarSystemApp.test.tsx src/components/ui/MissionChip.test.tsx src/App.mission.test.tsx src/App.test.tsx`

Expected: PASS for wrong answer, correct answer, countdown, manual advance, final mission, and reset behavior.

- [ ] **Step 8: Commit**

```bash
git add src/lib/missions.ts src/lib/missions.test.ts src/hooks/useSolarSystemApp.ts src/hooks/useSolarSystemApp.test.tsx src/components/ui/MissionChip.tsx src/components/ui/MissionChip.test.tsx src/App.tsx src/App.mission.test.tsx src/styles/app.css
git commit -m "feat: add formative mission feedback and countdown"
```

### Task 5: Discoverable Discrete Speed Controls

**Files:**
- Modify: `src/components/ui/ControlBar.tsx`
- Modify: `src/components/ui/ControlBar.test.tsx`
- Modify: `src/styles/app.css`

**Interfaces:**
- Consumes: `speedOptions`, `formatSpeedMultiplier`, `onSpeedChange(number)`
- Produces: range `aria-valuetext` and quick-select buttons for `0.25`, `1`, and `10`

- [ ] **Step 1: Write failing interaction and accessibility tests**

Extend `ControlBar.test.tsx` to require:

```ts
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
await user.click(screen.getByRole("button", { name: "10배속으로 설정" }));
expect(onSpeedChange).toHaveBeenCalledWith(10);
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `npm run test -- --run src/components/ui/ControlBar.test.tsx`

Expected: FAIL because the slider has no value text and no anchor buttons.

- [ ] **Step 3: Add compact quick-select controls without changing allowed speeds**

Set `aria-valuetext={formatSpeedMultiplier(speedMultiplier)}` on the existing range. Directly below it, render buttons from this fixed list:

```ts
const speedAnchors = [0.25, 1, 10] as const;
```

Each button must use `aria-label={`${speed}배속으로 설정`}`, `aria-pressed={speedMultiplier === speed}`, call `onSpeedChange(speed)`, and display `formatSpeedMultiplier(speed)`. Do not replace the range; it remains the control for every allowed discrete value.

- [ ] **Step 4: Style anchors as a compact three-point scale**

Add `.speed-control__anchors` as a three-column grid and `.speed-control__anchor` as a low-emphasis pill button. Use the existing yellow accent only for `[aria-pressed="true"]`; keep the row under 2.25rem tall on mobile.

- [ ] **Step 5: Verify speed behavior and layout regressions**

Run: `npm run test -- --run src/components/ui/ControlBar.test.tsx src/lib/speed-options.test.ts`

Run: `npm run build && npx playwright test tests/e2e/mobile-layout.spec.ts`

Expected: all allowed speeds remain discrete, `x1` remains initial, anchors work by mouse and keyboard semantics, and the mobile surfaces still do not overlap.

- [ ] **Step 6: Commit**

```bash
git add src/components/ui/ControlBar.tsx src/components/ui/ControlBar.test.tsx src/styles/app.css
git commit -m "feat: clarify discrete orbit speed controls"
```

## Final Verification

- [ ] Run: `npm run check`
- [ ] Run: `npm audit --audit-level=low`
- [ ] Run: `git diff --check $(git merge-base HEAD main)..HEAD`
- [ ] Confirm the main orbit scene still uses its existing `56vh` minimum and no task changed NASA media or Remotion output files.
- [ ] Dispatch a whole-branch review against this plan, fix every Critical or Important issue, and re-run the complete verification commands.
