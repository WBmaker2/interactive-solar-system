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
  test("runs each mobile project in its declared browser engine", async ({ page }, testInfo) => {
    const expectedBrowserName = testInfo.project.name === "chromium-mobile" ? "chromium" : "webkit";

    expect(page.context().browser()?.browserType().name()).toBe(expectedBrowserName);
  });

  test("keeps the planet controls, info sheet, and control bar in non-overlapping flow", async ({
    page,
  }) => {
    await page.goto(appEntryPath);

    const planetControls = page.locator(".scene-stage__planet-controls");
    const infoSheet = page.getByRole("complementary", { name: "행성 정보 바텀 시트" });
    const controlBar = page.getByRole("contentinfo", { name: "태양계 조작 바" });

    await expectBefore(planetControls, infoSheet);
    await expectBefore(infoSheet, controlBar);
  });

  test("keeps the sticky control bar in view without covering the preceding info sheet", async ({
    page,
  }) => {
    await page.goto(appEntryPath);
    await page.getByRole("button", { name: "지구 선택" }).click();

    const infoSheet = page.getByRole("complementary", { name: "행성 정보 바텀 시트" });
    const controlBar = page.getByRole("contentinfo", { name: "태양계 조작 바" });

    await page.evaluate(() => {
      // The control bar is the final flow element, so add test-only scroll runway to reach its sticky threshold.
      const scrollRunway = document.createElement("div");
      const content = document.querySelector(".app-shell__content");

      if (!content) {
        throw new Error("app content is required to test control bar stickiness");
      }

      scrollRunway.setAttribute("data-test-scroll-runway", "true");
      scrollRunway.style.height = "calc(100vh + 2rem)";
      content.append(scrollRunway);
    });
    await controlBar.scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, window.innerHeight + 32));
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { message: "control bar should be reached by scrolling" })
      .toBeGreaterThan(0);

    const [infoSheetBox, controlBarLayout, viewportHeight] = await Promise.all([
      infoSheet.boundingBox(),
      controlBar.evaluate((element) => {
        const stickyBox = element.getBoundingClientRect();
        const inlinePosition = element.style.position;

        element.style.position = "static";
        const normalFlowY = element.getBoundingClientRect().y;
        element.style.position = inlinePosition;

        return {
          height: stickyBox.height,
          normalFlowY,
          position: getComputedStyle(element).position,
          y: stickyBox.y,
        };
      }),
      page.evaluate(() => window.innerHeight),
    ]);

    expect(infoSheetBox).not.toBeNull();
    expect(controlBarLayout.position).toBe("sticky");
    expect(controlBarLayout.y).toBeGreaterThanOrEqual(0);
    expect(controlBarLayout.y + controlBarLayout.height).toBeLessThanOrEqual(viewportHeight);
    expect(controlBarLayout.y).toBeGreaterThan(controlBarLayout.normalFlowY + 1);
    expect(infoSheetBox!.y + infoSheetBox!.height).toBeLessThanOrEqual(controlBarLayout.y + 1);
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
});
