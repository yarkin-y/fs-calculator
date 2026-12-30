import { defineConfig } from "@playwright/test";
import { env } from "node:process";

const container = env.TEST_CONTAINER === "1";
const baseURL = container ? "http://127.0.0.1:8080" : "http://127.0.0.1:5173";

export default defineConfig({
  testDir: "./e2e",
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    {
      name: "firefox",
      testMatch: "**/keypad.smoke.spec.ts",
      use: { browserName: "firefox" },
    },
    {
      name: "webkit",
      testMatch: "**/keypad.smoke.spec.ts",
      use: { browserName: "webkit" },
    },
  ],
  use: {
    baseURL,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    actionTimeout: 5000,
  },
  webServer: container
    ? []
    : [
        {
          command: "go run ./cmd/server",
          cwd: "../backend",
          env: { PORT: "8080" },
          url: "http://127.0.0.1:8080/healthz",
        },
        {
          command: "npm run dev -- --host 127.0.0.1",
          url: baseURL,
        },
      ],
});
