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

const patient = (page, name) => page.getByRole("list", { name: "Patients" }).getByRole("button", { name: new RegExp(`^${name}`) });
const openMaya = (page) => patient(page, "Maya Alvarez").click();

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
  await openMaya(page);
  await button(page, "See patient history").click();
  await page.getByRole("tab", { name: "Overview" }).click();
  const lab = page.getByRole("region", { name: "Tests" }).getByRole("button", { name: /HbA1c/ });
  await expect(lab).toContainText("Waiting for result");
  await attachLab(page);
  await expect(lab).toContainText("Result received");
  await submit(page);
  await button(page, "Approve", { exact: true }).click();
  await expect(guide(page)).toContainText("Story complete");
  await expect(page.getByText("is approved.")).toBeVisible();
});

test("a denial can be appealed", async ({ page }) => {
  await openMaya(page);
  await attachLab(page);
  await submit(page);
  await button(page, "Deny").click();
  await button(page, "Start appeal").click();
  await expect(pa(page).getByRole("paragraph").filter({ hasText: /^Appeal started$/ })).toBeVisible();
});

test("the prescriber is not asked until the lab is current", async ({ page }) => {
  await openMaya(page);
  await button(page, "Prescriber sign-off").click();
  await expect(page.getByText("Not ready for the prescriber yet")).toBeVisible();
  await expect(button(page, /Sign and confirm/)).toHaveCount(0);
});

test("sending direct to the insurer brings the data into view", async ({ page }) => {
  await openMaya(page);
  await button(page, "Direct to insurer").click();
  await expect(pa(page).getByText("Data the insurer receives")).toBeInViewport({ ratio: 1 });
});

test("staff must correct a low-confidence fax before verifying it", async ({ page }) => {
  await button(page, "Open faxes").click();
  await button(page, /^Open Handwritten metformin/).click();
  await expect(button(page, "Mark verified")).toBeDisabled();
  await button(page, /Use suggestion/).first().click();
  await button(page, /Use suggestion/).first().click();
  await button(page, "Mark verified").click();
  await expect(button(page, "Verified", { exact: true })).toBeVisible();
});

test("faxes are grouped by importance, urgent first", async ({ page }) => {
  await button(page, "Open faxes").click();
  const groups = panel(page, "Faxes").locator("section[aria-label]");
  await expect(groups).toHaveCount(4);
  await expect(groups.first()).toContainText("Insurance audit notice");
  await button(page, /^Open Insurance audit/).click();
  await button(page, "Mark as done").click();
  await button(page, "Back to all faxes").click();
  await expect(groups).toHaveCount(3);
});

test("it starts with a patient list and both side panels closed", async ({ page }) => {
  await expect(page.getByRole("list", { name: "Patients" }).getByRole("button")).toHaveCount(8);
  await expect(button(page, "Open faxes")).toBeVisible();
  await expect(button(page, "Open prior authorization")).toBeVisible();
  await button(page, "Open Maya").click();
  await expect(patient(page, "Maya Alvarez")).toHaveAttribute("aria-expanded", "true");
  await expect(button(page, "Fax the clinic for a new test")).toBeVisible();
});

test("prior authorization follows the open patient, and faxes do not", async ({ page }) => {
  const faxes = panel(page, "Faxes").getByRole("article");
  const count = await faxes.count();
  await patient(page, "Marcus Chen").click();
  const tabs = pa(page).getByRole("group", { name: "Prior authorizations for Marcus Chen" });
  await expect(tabs.getByRole("button", { name: /Repatha/ })).toHaveAttribute("aria-pressed", "true");
  await tabs.getByRole("button", { name: /Ozempic/ }).click();
  await expect(pa(page).getByText(/^Approved. Reference/)).toBeVisible();
  await patient(page, "Priya Nair").click();
  await expect(pa(page).getByText("For Priya Nair", { exact: false })).toBeVisible();
  await page.getByRole("main").getByRole("button", { name: /^Aimovig/ }).click();
  await expect(button(page, "Start appeal")).toBeVisible();
  await patient(page, "Hannah Lee").click();
  await expect(pa(page).getByText("No prior authorizations")).toBeVisible();
  expect(await faxes.count()).toBe(count);
  await patient(page, "Hannah Lee").click();
  await expect(button(page, "Open prior authorization")).toBeVisible();
});

test("a patient can be found and their full history read", async ({ page }) => {
  await page.getByLabel("Find a patient").fill("asthma");
  await expect(page.getByRole("list", { name: "Patients" }).getByRole("button")).toHaveCount(1);
  await patient(page, "Samuel Ortiz").click();
  await button(page, "See patient history").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Samuel Ortiz");
  await expect(page.getByText("Office visit with Dr. Okafor").first()).toBeVisible();
  await expect(page.getByText("Prior authorization denied")).toBeVisible();
  await button(page, "All patients").click();
  await expect(patient(page, "Samuel Ortiz")).toHaveAttribute("aria-expanded", "true");
});

test("a finished packet for another patient can be submitted", async ({ page }) => {
  await patient(page, "Grace Thompson").click();
  await button(page, "Submit to insurer").click();
  await button(page, "Deny").click();
  await button(page, "Start appeal").click();
  await expect(pa(page).getByRole("paragraph").filter({ hasText: /^Appeal started$/ })).toBeVisible();
});

test("the arrows open and close each side panel", async ({ page }) => {
  await button(page, "Open faxes").click();
  await expect(button(page, /^Open Insurance audit/)).toBeVisible();
  await button(page, "Open prior authorization").click();
  await expect(pa(page).getByText("Open a patient")).toBeVisible();
  await button(page, "Close faxes").click();
  await expect(button(page, /^Open Insurance audit/)).toBeHidden();
  await button(page, "Close prior authorization").click();
  await expect(pa(page).getByText("Open a patient")).toBeHidden();
});

test("an arrow bar resizes its panel by drag or keyboard, and closes only on a click", async ({ page }) => {
  await button(page, "Open faxes").click();
  const panel = page.getByRole("complementary", { name: "Faxes" });
  const bar = button(page, "Close faxes");
  const width = async () => Math.round((await panel.boundingBox()).width);
  await expect.poll(width).toBeGreaterThan(440);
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
  await openMaya(page);
  await button(page, /^Tried metformin first/).click();
  await button(page, "Refill history, 120 days").click();
  await expect(page.getByText("120 days filled, Aug to Nov 2026", { exact: false })).toBeVisible();
});

test("the guide can be hidden, shown again, and reset", async ({ page }) => {
  await button(page, "Hide guide").click();
  await expect(guide(page)).toHaveCount(0);
  await button(page, "Show guide").click();
  await openMaya(page);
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
