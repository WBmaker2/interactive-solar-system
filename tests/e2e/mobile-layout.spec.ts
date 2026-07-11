import { expect, test, type Locator } from "@playwright/test";

const appEntryPath = "./";

async function expectNormalFlowBefore(first: Locator, second: Locator) {
  const [isBeforeInDocument, layout] = await Promise.all([
    first.evaluate(
      (element, followingElement) =>
        Boolean(element.compareDocumentPosition(followingElement) & Node.DOCUMENT_POSITION_FOLLOWING),
      await second.elementHandle(),
    ),
    first.evaluate(
      (element, followingElement) => {
        const firstBox = element.getBoundingClientRect();
        const secondBox = followingElement.getBoundingClientRect();

        return {
          firstBottom: firstBox.bottom + window.scrollY,
          secondTop: secondBox.top + window.scrollY,
        };
      },
      await second.elementHandle(),
    ),
  ]);

  expect(isBeforeInDocument).toBe(true);
  expect(layout.firstBottom).toBeLessThanOrEqual(layout.secondTop + 1);
}

test.describe("mobile layout safety", () => {
  test("runs each mobile project in its declared browser engine", async ({ page }, testInfo) => {
    const expectedBrowserName = testInfo.project.name === "chromium-mobile" ? "chromium" : "webkit";

    expect(page.context().browser()?.browserType().name()).toBe(expectedBrowserName);
  });

  test("keeps planet controls, the control bar, and the info sheet in non-overlapping document flow", async ({
    page,
  }) => {
    await page.goto(appEntryPath);

    const planetControls = page.locator(".scene-stage__planet-controls");
    const infoSheet = page.getByRole("complementary", { name: "행성 정보 바텀 시트" });
    const controlBar = page.getByRole("contentinfo", { name: "태양계 조작 바" });

    await expectNormalFlowBefore(planetControls, controlBar);
    await expectNormalFlowBefore(controlBar, infoSheet);
    await expect(controlBar).toHaveCSS("position", "relative");
  });

  test("keeps selected Earth information after the control bar without overlap when scrolled", async ({
    page,
  }) => {
    await page.goto(appEntryPath);
    await page.getByRole("button", { name: "지구 선택" }).click();

    const planetControls = page.locator(".scene-stage__planet-controls");
    const infoSheet = page.getByRole("complementary", { name: "행성 정보 바텀 시트" });
    const controlBar = page.getByRole("contentinfo", { name: "태양계 조작 바" });

    await infoSheet.scrollIntoViewIfNeeded();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    await expectNormalFlowBefore(planetControls, controlBar);
    await expectNormalFlowBefore(controlBar, infoSheet);
    await expect(infoSheet).toContainText("지구");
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

  test("keeps the quick speed anchors compact and on one row at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(appEntryPath);

    const anchors = page.locator(".speed-control__anchors");
    const anchorButtons = anchors.getByRole("button");
    const [anchorsBox, buttonBoxes] = await Promise.all([
      anchors.boundingBox(),
      anchorButtons.evaluateAll((buttons) =>
        buttons.map((button) => {
          const box = button.getBoundingClientRect();

          return { height: box.height, left: box.left, right: box.right, y: box.y };
        })
      ),
    ]);

    expect(anchorsBox).not.toBeNull();
    expect(anchorsBox!.height).toBeLessThanOrEqual(36);
    expect(buttonBoxes).toHaveLength(3);

    for (const box of buttonBoxes) {
      expect(box.height).toBeLessThanOrEqual(36);
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(320);
      expect(Math.abs(box.y - buttonBoxes[0].y)).toBeLessThanOrEqual(1);
    }
  });

  test("keeps the opened update history within a 320px viewport", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(appEntryPath);
    await page.locator(".update-history > summary").click();

    const panel = page.getByRole("region", { name: "업데이트 내역" });
    const panelBox = await panel.boundingBox();
    const dimensions = await panel.evaluate((element) => ({
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
    }));

    expect(panelBox).not.toBeNull();
    expect(panelBox!.x).toBeGreaterThanOrEqual(0);
    expect(panelBox!.x + panelBox!.width).toBeLessThanOrEqual(320);
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(320);
  });
});
