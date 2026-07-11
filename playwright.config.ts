import { defineConfig, devices } from "@playwright/test";

const localPreviewPort = process.env.PLAYWRIGHT_PORT ?? "4373";
const localPreviewOrigin = `http://127.0.0.1:${localPreviewPort}`;
const localPreviewBasePath =
  process.env.PLAYWRIGHT_BASE_PATH ?? "/interactive-solar-system/";
const localPreviewURL = new URL(localPreviewBasePath, localPreviewOrigin).toString();
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? localPreviewURL;
const useExternalBaseURL = Boolean(process.env.PLAYWRIGHT_BASE_URL);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "output/playwright/report" }],
  ],
  outputDir: "output/playwright/test-results",
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  webServer: useExternalBaseURL
    ? undefined
    : {
        command: `npm run serve:dist -- --host 127.0.0.1 --port ${localPreviewPort} --base ${localPreviewBasePath}`,
        url: localPreviewURL,
        reuseExistingServer: false,
        stdout: "pipe",
        stderr: "pipe",
        timeout: 120000,
      },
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
      use: {
        ...devices["iPhone 13"],
        browserName: "chromium",
      },
    },
    {
      name: "webkit-mobile",
      testMatch: /mobile-layout\.spec\.ts/,
      use: {
        ...devices["iPhone 13"],
        browserName: "webkit",
      },
    },
  ],
});
