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
const more = (page) => button(page, "More", { exact: true }).click();
const openQueue = (page) => page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: /^Intake/ }).click();
const pa = (page) => page.getByRole("complementary", { name: "Prior Auth Workspace" });

async function attachLab(page) {
  await button(page, "Request Updated Lab via Outbound Fax").click();
  await pa(page).getByRole("button", { name: /Simulate Clinic Reply/ }).click();
  await pa(page).getByRole("button", { name: "Attach to PA Workspace" }).click();
  await expect(guide(page)).toContainText("Step 4 of 6");
}

async function submit(page) {
  await button(page, "Send to Prescriber").click();
  await expect(button(page, /Confirm, Sign/)).toBeDisabled();
  await page.getByText("Inadequate glycemic control on max").click();
  await button(page, /Confirm, Sign/).click();
  await expect(guide(page)).toContainText("Step 5 of 6");
  await button(page, "Submit PA", { exact: true }).click();
  await expect(guide(page)).toContainText("Step 6 of 6");
}

test("the guide leads from missing lab to approval", async ({ page }) => {
  await expect(guide(page)).toContainText("Step 1 of 6");
  const labOrder = page.getByRole("group", { name: "Orders" }).getByRole("button", { name: /HbA1c/ });
  await expect(labOrder).toContainText("Awaiting report");
  await attachLab(page);
  await expect(labOrder).toContainText("Report received");
  await submit(page);
  await button(page, "Approve PA").click();
  await expect(guide(page)).toContainText("Story complete");
  await expect(page.getByText("Claim paid:")).toBeVisible();
});

test("a denial can be appealed", async ({ page }) => {
  await attachLab(page);
  await submit(page);
  await button(page, "Deny + Appeal").click();
  await button(page, "Start Appeal").click();
  await expect(page.getByText("Appeal opened", { exact: true })).toBeVisible();
});

test("the prescriber is not asked until the lab is current", async ({ page }) => {
  await more(page);
  await button(page, "Prescriber View").click();
  await expect(page.getByText("Not ready for the prescriber yet")).toBeVisible();
  await expect(button(page, /Confirm, Sign/)).toHaveCount(0);
});

test("switching to Phase 2 shows the FHIR preview even when the panel is scrolled down", async ({ page }) => {
  await pa(page).getByText("It never makes a clinical decision").scrollIntoViewIfNeeded();
  await more(page);
  await button(page, /^Phase 2/).click();
  await expect(pa(page).getByText("FHIR R4 Da Vinci PAS preview")).toBeInViewport({ ratio: 1 });
});

test("staff must correct a low-confidence fax before verifying it", async ({ page }) => {
  await openQueue(page);
  await button(page, /^Open FAX-103/).click();
  await expect(button(page, "Mark Verified")).toBeDisabled();
  await button(page, /Use suggestion/).first().click();
  await button(page, /Use suggestion/).first().click();
  await button(page, "Mark Verified").click();
  await expect(button(page, "Verified", { exact: true })).toBeVisible();
});

test("a sidebar filter opens the queue with matching items only", async ({ page }) => {
  await openQueue(page);
  await page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Audits" }).click();
  await expect(button(page, /^Open FAX-102/)).toBeVisible();
  await expect(button(page, /^Open FAX-101/)).toHaveCount(0);
});

test("one work panel is open at a time", async ({ page }) => {
  await expect(button(page, /^Open FAX-101/)).toHaveCount(0);
  await openQueue(page);
  await expect(button(page, /^Open FAX-101/)).toBeVisible();
  await expect(button(page, "Request Updated Lab via Outbound Fax")).toBeHidden();
  await button(page, "Collapse intake panel").click();
  await expect(button(page, "Request Updated Lab via Outbound Fax")).toBeVisible();
});

test("the phone menu switches cases and closes itself", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await button(page, "Open menu").click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await menu.getByRole("group", { name: "Cases" }).getByRole("button").nth(1).click();
  await expect(menu).toHaveCount(0);
  await expect(guide(page)).toContainText("Finished case");
});

test("the guide can be hidden, shown again, and reset", async ({ page }) => {
  await button(page, "Hide guide").click();
  await expect(guide(page)).toHaveCount(0);
  await more(page);
  await button(page, "Show guide").click();
  await attachLab(page);
  await button(page, "Reset Demo").click();
  await expect(guide(page)).toContainText("Step 1 of 6");
});

for (const [width, height] of [[360, 740], [390, 844], [768, 1024], [960, 640], [1056, 680], [1280, 620], [1440, 860], [1920, 1080]]) {
  test(`fits ${width} x ${height} without page scrollbars`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await expect(guide(page)).toBeVisible();
    const size = await page.evaluate(() => {
      const d = document.documentElement;
      const strip = document.querySelector("[aria-label=Guide]").parentElement;
      return { x: d.scrollWidth - innerWidth, y: d.scrollHeight - innerHeight, strip: strip.scrollWidth - strip.clientWidth, root: document.querySelector(".ac-root").clientHeight - innerHeight };
    });
    expect(size).toEqual({ x: 0, y: 0, strip: 0, root: 0 });
    await expect(page.getByText("SYNTHETIC DEMO • ZERO PHI")).toBeInViewport({ ratio: 1 });
  });
}
