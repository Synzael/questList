import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: "html",
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "on-first-retry",
  },
  webServer: process.env.PLAYWRIGHT_MANUAL_SERVER
    ? undefined
    : {
        command: "pnpm dev --hostname 0.0.0.0 --port 3100",
        url: "http://127.0.0.1:3100",
        reuseExistingServer: !process.env.CI,
        env: {
          NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ??
            "pk_test_ZHVtbXkucXVlc3RsaXN0LmRldiQ",
          CLERK_SECRET_KEY:
            process.env.CLERK_SECRET_KEY ?? "sk_test_dummy_questlist",
          NEXT_PUBLIC_CLERK_SIGN_IN_URL: "/sign-in",
          NEXT_PUBLIC_CLERK_SIGN_UP_URL: "/sign-up",
          NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL: "/dashboard",
          NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL: "/dashboard",
        },
      },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: {
          args: [
            "--no-proxy-server",
            "--proxy-server=direct://",
            "--proxy-bypass-list=<-loopback>",
            "--host-resolver-rules=MAP localhost 127.0.0.1",
          ],
        },
      },
    },
  ],
});
