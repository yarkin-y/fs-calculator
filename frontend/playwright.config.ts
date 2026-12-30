import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:5173";

export default defineConfig({
  testDir: "./e2e",
  use: {
    baseURL,
    browserName: "chromium",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    actionTimeout: 5000,
  },
  webServer: [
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
