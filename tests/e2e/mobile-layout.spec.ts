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
