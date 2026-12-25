import { expect, test } from "@playwright/test";

let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
});
test.afterEach(() => expect(errors).toEqual([]));

const button = (page, name, opts) => page.getByRole("button", { name, ...opts });
const guide = (page) => page.getByRole("region", { name: "Guide" });
const panel = (page, name) => page.getByRole("complementary", { name });
const pa = (page) => panel(page, "Prior authorization");

async function attachLab(page) {
  await button(page, "Fax the clinic for a new test").click();
  await pa(page).getByRole("button", { name: "Play the clinic's reply" }).click();
  await pa(page).getByRole("button", { name: "Add to request" }).click();
  await expect(guide(page)).toContainText("Step 4 of 6");
}

async function submit(page) {
  await button(page, "Open for Dr. Daniel Okafor").click();
  await expect(button(page, /Sign and confirm/)).toBeDisabled();
  await page.getByText("Inadequate glycemic control on max").click();
  await button(page, /Sign and confirm/).click();
  await expect(guide(page)).toContainText("Step 5 of 6");
  await button(page, "Submit to insurer").click();
  await expect(guide(page)).toContainText("Step 6 of 6");
}

test("the guide leads from missing lab to approval", async ({ page }) => {
  await expect(guide(page)).toContainText("Step 1 of 6");
  const lab = page.getByRole("region", { name: "Tests" }).getByRole("button", { name: /HbA1c/ });
  await expect(lab).toContainText("Waiting for result");
  await attachLab(page);
  await expect(lab).toContainText("Result received");
  await submit(page);
  await button(page, "Approve").click();
  await expect(guide(page)).toContainText("Story complete");
  await expect(page.getByText("is approved.")).toBeVisible();
});

test("a denial can be appealed", async ({ page }) => {
  await attachLab(page);
  await submit(page);
  await button(page, "Deny").click();
  await button(page, "Start appeal").click();
  await expect(page.getByText("Appeal started", { exact: true })).toBeVisible();
});

test("the prescriber is not asked until the lab is current", async ({ page }) => {
  await button(page, "Prescriber sign-off").click();
  await expect(page.getByText("Not ready for the prescriber yet")).toBeVisible();
  await expect(button(page, /Sign and confirm/)).toHaveCount(0);
});

test("sending direct to the insurer brings the data into view", async ({ page }) => {
  await button(page, "Direct to insurer").click();
  await expect(pa(page).getByText("Data the insurer receives")).toBeInViewport({ ratio: 1 });
});

test("staff must correct a low-confidence fax before verifying it", async ({ page }) => {
  await button(page, /^Open Handwritten metformin/).click();
  await expect(button(page, "Mark verified")).toBeDisabled();
  await button(page, /Use suggestion/).first().click();
  await button(page, /Use suggestion/).first().click();
  await button(page, "Mark verified").click();
  await expect(button(page, "Verified", { exact: true })).toBeVisible();
});

test("faxes are grouped by importance, urgent first", async ({ page }) => {
  const groups = panel(page, "Faxes").locator("section[aria-label]");
  await expect(groups).toHaveCount(4);
  await expect(groups.first()).toContainText("Insurance audit notice");
  await button(page, /^Open Insurance audit/).click();
  await button(page, "Mark as done").click();
  await button(page, "Back to all faxes").click();
  await expect(groups).toHaveCount(3);
});

test("a patient can be found, opened and their history read", async ({ page }) => {
  await page.getByLabel("Find a patient").fill("asthma");
  await button(page, "Open Samuel Ortiz").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Samuel Ortiz");
  await expect(pa(page).getByText("No prior authorization")).toBeVisible();
  await page.getByRole("tab", { name: "History" }).click();
  await expect(page.getByText("Office visit with Dr. Okafor")).toBeVisible();
  await button(page, "Prescriber sign-off").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await button(page, "Open Maya's request").click();
  await expect(guide(page)).toContainText("Step 1 of 6");
});

test("the arrows close and open each side panel", async ({ page }) => {
  const record = page.getByRole("main");
  const before = (await record.boundingBox()).width;
  await button(page, "Close faxes").click();
  await expect(button(page, /^Open Insurance audit/)).toBeHidden();
  await button(page, "Close prior authorization").click();
  await expect(button(page, "Fax the clinic for a new test")).toBeHidden();
  await expect.poll(async () => (await page.getByRole("heading", { level: 1 }).boundingBox()).x).toBeGreaterThan(before / 4);
  await button(page, "Open faxes").click();
  await expect(button(page, /^Open Insurance audit/)).toBeVisible();
  await button(page, "Open prior authorization").click();
  await expect(button(page, "Fax the clinic for a new test")).toBeVisible();
});

test("an arrow bar resizes its panel by drag or keyboard, and closes only on a click", async ({ page }) => {
  const panel = page.getByRole("complementary", { name: "Faxes" });
  const bar = button(page, "Close faxes");
  const width = async () => Math.round((await panel.boundingBox()).width);
  const start = await width();
  const b = await bar.boundingBox();
  await page.mouse.move(b.x + 14, b.y + 100);
  await page.mouse.down();
  await page.mouse.move(b.x - 36, b.y + 100, { steps: 4 });
  await page.mouse.up();
  await expect(bar).toBeVisible();
  await expect.poll(width).toBe(start - 50);
  await bar.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(width).toBeGreaterThan(start - 50);
  await page.keyboard.press("Enter");
  await expect(button(page, "Open faxes")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(bar).toBeFocused();
});

test("evidence opens the right part of the patient record", async ({ page }) => {
  await button(page, "All patients").click();
  await button(page, /^Tried metformin first/).click();
  await button(page, "Refill history, 120 days").click();
  await expect(page.getByText("Metformin 1000 mg refills")).toBeVisible();
});

test("the guide can be hidden, shown again, and reset", async ({ page }) => {
  await button(page, "Hide guide").click();
  await expect(guide(page)).toHaveCount(0);
  await button(page, "Show guide").click();
  await attachLab(page);
  await button(page, "Reset demo").click();
  await expect(guide(page)).toContainText("Step 1 of 6");
});

for (const [width, height] of [[360, 740], [390, 844], [768, 1024], [960, 640], [1056, 680], [1280, 620], [1440, 860], [1920, 1080]]) {
  test(`fits ${width} x ${height} without page scrollbars`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await expect(guide(page)).toBeVisible();
    const size = await page.evaluate(() => {
      const d = document.documentElement;
      const bar = document.querySelector(".ac-root header").firstElementChild;
      return { x: d.scrollWidth - innerWidth, y: d.scrollHeight - innerHeight, bar: bar.scrollWidth - bar.clientWidth, root: document.querySelector(".ac-root").clientHeight - innerHeight };
    });
    expect(size).toEqual({ x: 0, y: 0, bar: 0, root: 0 });
  });
}
