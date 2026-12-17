import { test, expect, type Page } from "@playwright/test";

// The dev server compiles the dashboard on first visit.
test.slow();

const CLOSE_RESPONSE_TIMEOUT_MS = 1000;

// An installed clock still runs in real time; pause it so only runFor moves it.
async function stopClock(page: Page) {
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
}

// The embedded profea-app, stubbed: answers request-close with `answer`, or
// stays silent when it is null.
async function openForm(page: Page, answer: boolean | null) {
  await page.route(/\/profiles-app\/\?/, route =>
    route.fulfill({
      contentType: "text/html",
      body: `<!DOCTYPE html><script>
        window.closeRequests = 0;
        addEventListener("message", e => {
          if (e.data?.source !== "albina" || e.data.type !== "request-close") return;
          window.closeRequests++;
          const ok = ${JSON.stringify(answer)};
          if (ok !== null) {
            parent.postMessage({ source: "profea-app", type: "close-response", ok }, e.origin);
          }
        });
      </script>`
    })
  );
  await page.goto("profiles?edit=new");
  const modal = page.locator("dialog.modal", { has: page.locator("iframe") });
  await expect(modal).toBeVisible();
  return modal;
}

test("profile form closes when the app agrees", async ({ page }) => {
  const modal = await openForm(page, true);
  await modal.locator(".modal-close-btn").click();
  await expect(modal).toBeHidden();
  await expect(page).not.toHaveURL(/edit=/);
});

test("profile form stays open when the app closed its own dialog", async ({
  page
}) => {
  const modal = await openForm(page, false);
  const frame = modal.locator("iframe").contentFrame();
  await stopClock(page);
  await modal.locator(".modal-close-btn").click();
  await expect
    .poll(() => frame.locator("body").evaluate(() => window.closeRequests))
    .toBe(1);
  await page.clock.runFor(CLOSE_RESPONSE_TIMEOUT_MS);
  await expect(modal).toBeVisible();
});

test("profile form closes anyway when the app does not answer", async ({
  page
}) => {
  const modal = await openForm(page, null);
  await stopClock(page);
  await modal.locator(".modal-close-btn").click();
  await page.clock.runFor(CLOSE_RESPONSE_TIMEOUT_MS - 1);
  await expect(modal).toBeVisible();
  await page.clock.runFor(1);
  await expect(modal).toBeHidden();
});

declare global {
  interface Window {
    closeRequests: number;
  }
}
