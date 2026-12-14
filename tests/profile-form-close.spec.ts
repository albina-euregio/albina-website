import { test, expect, type Page } from "@playwright/test";

// The dev server compiles the dashboard on first visit.
test.slow();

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
  await modal.locator(".modal-close-btn").click();
  await expect
    .poll(() => frame.locator("body").evaluate(() => window.closeRequests))
    .toBe(1);
  // Longer than the host's wait for an answer.
  await page.waitForTimeout(1500);
  await expect(modal).toBeVisible();
});

test("profile form closes anyway when the app does not answer", async ({
  page
}) => {
  const modal = await openForm(page, null);
  await modal.locator(".modal-close-btn").click();
  await expect(modal).toBeHidden();
});

declare global {
  interface Window {
    closeRequests: number;
  }
}
