import { expect, test } from "@playwright/test";

let errors;
test.beforeEach(async ({ page }, testInfo) => {
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  /* Every test but the sign-in ones starts inside the app. */
  if (!testInfo.title.startsWith("sign-in")) await page.addInitScript(() => sessionStorage.setItem("authcare-signed-in", "yes"));
  await page.goto("/");
});
test.afterEach(() => expect(errors).toEqual([]));

const button = (page, name, opts) => page.getByRole("button", { name, ...opts });
const guide = (page) => page.getByRole("region", { name: "Guide" });
const panel = (page, name) => page.getByRole("complementary", { name });
const pa = (page) => panel(page, "Prior authorization");

/* A side panel slides open. Clicking inside it before it stops can land on the moving arrow bar. */
const settled = (el) => expect.poll(() => el.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
async function openFaxes(page) {
  await button(page, "Open faxes").click();
  await settled(panel(page, "Faxes"));
}

const patient = (page, name) => page.getByRole("list", { name: "Patients" }).getByRole("button", { name: new RegExp(`^${name}`) });
const openMaya = (page) => patient(page, "Maya Alvarez").click();

async function attachLab(page) {
  await button(page, "Request HbA1c from lab").click();
  const faxes = panel(page, "Faxes");
  await faxes.getByRole("button", { name: "Simulate reply" }).click();
  await faxes.getByRole("button", { name: "Attach to prior authorization" }).click();
  await expect(guide(page)).toContainText("Step 4 of 8");
}

/* The specialist sends the request to the provider, who signs it in their own view. */
async function sign(page, reason) {
  await pa(page).getByRole("button", { name: /^Send to Dr\. .* to sign$/ }).click();
  await button(page, "Open provider view (demo)").or(button(page, /^Provider view/)).first().click();
  if (reason) {
    await expect(button(page, /Sign and confirm/)).toBeDisabled();
    await page.getByText(reason).click();
  }
  await button(page, reason ? /Sign and confirm/ : /Sign letter/).click();
  await button(page, "Specialist view").or(button(page, "Back to specialist view")).first().click();
}

async function submit(page) {
  await sign(page, "Inadequate glycemic control on maximum");
  await expect(guide(page)).toContainText("Step 6 of 8");
  await pa(page).getByRole("button", { name: "Submit to payer" }).click();
  await expect(guide(page)).toContainText("Step 7 of 8");
}

const doors = (page) => page.locator("[data-door]");

test("sign-in opens the doors onto the closed strips and the patients", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Sign in to AuthCare" })).toBeVisible();
  await expect(page.locator("[data-entry]")).toHaveAttribute("inert", "");
  await expect(page.getByLabel("Password")).not.toBeEditable();
  await expect(button(page, "Sign in")).toBeFocused();
  await page.keyboard.press("Enter");
  const strip = await page.locator("aside").first().boundingBox();
  await expect.poll(async () => { const b = await doors(page).first().boundingBox().catch(() => null); return b ? [Math.round(b.y), Math.round(b.width)] : null; }, { intervals: [40] }).toEqual([Math.round(strip.y), Math.round(strip.width)]);
  await expect(doors(page)).toHaveCount(0);
  await openMaya(page);
  await page.reload();
  await expect(patient(page, "Maya Alvarez")).toBeVisible();
  await button(page, "Sign out").click();
  await expect(button(page, "Sign in")).toBeVisible();
  await page.reload();
  await expect(button(page, "Sign in")).toBeVisible();
});

test("sign-in names sit behind the box, then land on their strips", async ({ page }) => {
  const box = (sel) => page.evaluate((q) => { const b = document.querySelector(q).getBoundingClientRect(); return { left: b.left, right: b.right, x: b.left + b.width / 2, y: b.top + b.height / 2, h: b.height }; }, sel);
  const form = await box("form");
  const [faxes, pa] = [await box('[data-name="left"]'), await box('[data-name="right"]')];
  expect(faxes.left < form.left && faxes.right > form.left && pa.left < form.right && pa.right > form.right).toBe(true);
  expect(Math.max(Math.abs(faxes.y - form.y), Math.abs(pa.y - form.y))).toBeLessThan(1);
  expect(pa.h).toBeLessThan(form.h);
  const size = (side) => page.locator(`[data-name="${side}"]`).evaluate((el) => getComputedStyle(el).fontSize);
  expect(await size("left")).toBe(await size("right"));
  await button(page, "Sign in").click();
  /* Hold the animation at the moment the doors stop. */
  await page.evaluate(() => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 899.9; }));
  for (const side of ["left", "right"]) {
    const [name, strip] = [await box(`[data-name="${side}"]`), await box(`[data-strip-name="${side}"]`)];
    expect(Math.max(Math.abs(name.x - strip.x), Math.abs(name.y - strip.y), Math.abs(name.h - strip.h))).toBeLessThan(2);
  }
});

test("sign-in skips the doors when motion is reduced", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await button(page, "Sign in").click();
  await expect(patient(page, "Maya Alvarez")).toBeVisible({ timeout: 400 });
  await expect(doors(page)).toHaveCount(0);
});

for (const [width, height] of [[360, 640], [1440, 860], [740, 360]]) {
  test(`sign-in fits ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await button(page, "Sign in").click({ trial: true });
    expect(await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight])).toEqual([0, 0]);
    await button(page, "Sign in").click();
    await expect(patient(page, "Angela Brooks")).toBeInViewport();
    await expect(doors(page)).toHaveCount(0);
  });
}

test("the guide leads from missing lab to approval", async ({ page }) => {
  await expect(guide(page)).toContainText("Step 1 of 8");
  await openMaya(page);
  await button(page, "View patient history").click();
  await page.getByRole("tab", { name: "Summary" }).click();
  const lab = page.getByRole("region", { name: "Recent results" }).getByRole("button", { name: /^HbA1c/ });
  await expect(lab).toHaveCount(1);
  await attachLab(page);
  await expect(lab.first()).toContainText("8.1%");
  await submit(page);
  await button(page, "Approve", { exact: true }).click();
  await expect(guide(page)).toContainText("Step 8 of 8");
  await expect(page.getByText("is approved.")).toBeVisible();
  await expect(pa(page).getByRole("region", { name: "Authorization" })).toContainText("AUTH-DEMO-2207");
  await pa(page).getByRole("button", { name: "Notify pharmacy" }).click();
  await pa(page).getByRole("button", { name: "Notify patient" }).click();
  await expect(guide(page)).toContainText("Story complete");
  await expect(pa(page).getByText("Approved and closed")).toBeVisible();
});

test("a denial can be appealed", async ({ page }) => {
  await openMaya(page);
  await attachLab(page);
  await submit(page);
  await button(page, "Deny").click();
  await expect(pa(page).getByText("3 of 4 accepted")).toBeVisible();
  await expect(pa(page).getByRole("region", { name: "Denial" })).toContainText("The payer did not accept");
  await button(page, "Start appeal").click();
  const letter = pa(page).getByLabel("Appeal letter");
  await expect(letter).toHaveValue(/Maya Alvarez/);
  await letter.fill("Please review this decision again.");
  await sign(page);
  await expect(letter).toHaveCount(0);
  await button(page, "Send appeal to payer").click();
  await expect(pa(page).getByRole("region", { name: "Follow-up" })).toContainText("Decision expected");
  await button(page, "Upheld").click();
  await expect(pa(page).getByText("Denied after appeal").first()).toBeVisible();
  await button(page, "Tell patient about external review").click();
  await expect(pa(page).getByText("Patient told Dec 8")).toBeVisible();
});

test("a provider can send a request back with a reason", async ({ page }) => {
  await button(page, /^Provider view/).click();
  const view = page.getByRole("main", { name: "Provider view" });
  await view.getByLabel(/^Provider/).selectOption("whitfield");
  await expect(view.getByRole("article")).toContainText("Denise Carter");
  await button(page, "Return without signing").click();
  await page.getByLabel("What needs to change?").fill("Add the physical therapy dates.");
  await button(page, /^Return to /).click();
  await expect(view.getByText("Nothing to sign")).toBeVisible();
  await button(page, "Back to specialist view").click();
  await patient(page, "Denise Carter").click();
  await expect(pa(page).getByText("Add the physical therapy dates.")).toBeVisible();
  await expect(pa(page).getByRole("button", { name: "Send to Dr. Whitfield to sign" })).toBeVisible();
});

test("a late decision is followed up by phone", async ({ page }) => {
  await expect(patient(page, "Robert Hayes")).toContainText("Decision overdue");
  await patient(page, "Robert Hayes").click();
  const follow = pa(page).getByRole("region", { name: "Follow-up" });
  await expect(follow).toContainText("Dec 7, 2026, overdue");
  await follow.getByRole("button", { name: "Log a call" }).click();
  await follow.getByLabel("What the payer said").fill("In medical review.");
  await follow.getByRole("button", { name: "Save call" }).click();
  await expect(follow).toContainText("Dec 10, 2026");
  await expect(follow.getByRole("list", { name: "Calls to the payer" })).toContainText("In medical review.");
  await follow.getByLabel("Owner").selectOption("Nina Flores");
  await expect(follow.getByLabel("Owner")).toHaveValue("Nina Flores");
});

test("the provider is not asked until the lab is current", async ({ page }) => {
  await openMaya(page);
  await expect(button(page, /^Send to Dr/)).toHaveCount(0);
  await button(page, /^Provider view/).click();
  await page.getByLabel(/^Provider \(demo\)/).selectOption("okafor");
  await expect(page.getByText("Nothing to sign")).toBeVisible();
});

test("sending direct to the insurer brings the data into view", async ({ page }) => {
  await openMaya(page);
  await button(page, "Direct to payer").click();
  await expect(pa(page).getByText("FHIR payload")).toBeInViewport({ ratio: 1 });
});

test("staff must correct a low-confidence fax before verifying it", async ({ page }) => {
  await openFaxes(page);
  await button(page, /^Open Handwritten record/).click();
  await expect(button(page, "Mark verified")).toBeDisabled();
  await button(page, /Use suggestion/).first().click();
  await button(page, /Use suggestion/).first().click();
  await button(page, "Mark verified").click();
  await expect(button(page, "Verified", { exact: true })).toBeVisible();
});

test("faxes are grouped by importance, urgent first", async ({ page }) => {
  await openFaxes(page);
  await expect(panel(page, "Faxes").getByRole("heading", { level: 2 })).toHaveText("Faxes(555) 012-4100");
  const groups = panel(page, "Faxes").locator("section[aria-label]");
  await expect(groups).toHaveCount(4);
  await expect(groups.first()).toContainText("Payer request for information");
  await button(page, /^Open Payer request/).click();
  await button(page, "Send requested records").click();
  await expect(pa(page).getByText("For Marcus Chen", { exact: false })).toBeVisible();
  await openFaxes(page);
  await expect(groups.first()).not.toContainText("Marcus Chen");
  await button(page, /^Open Urgent payer request/).click();
  await button(page, "Send requested records").click();
  await expect(pa(page).getByText("For Angela Brooks", { exact: false })).toBeVisible();
  await openFaxes(page);
  await expect(groups).toHaveCount(3);
});

test("it starts with a patient list and both side panels closed", async ({ page }) => {
  await expect(page.getByRole("list", { name: "Patients" }).getByRole("button")).toHaveCount(11);
  await expect(button(page, "Open faxes")).toBeVisible();
  await expect(button(page, "Open prior authorization")).toBeVisible();
  await button(page, "Open Maya").click();
  await expect(patient(page, "Maya Alvarez")).toHaveAttribute("aria-expanded", "true");
  await expect(button(page, "Request HbA1c from lab")).toBeVisible();
});

test("prior authorization follows the open patient, and faxes do not", async ({ page }) => {
  const faxes = panel(page, "Faxes").getByRole("article");
  const count = await faxes.count();
  await patient(page, "Marcus Chen").click();
  const tabs = pa(page).getByRole("group", { name: "Prior authorizations for Marcus Chen" });
  await expect(tabs.getByRole("button", { name: /Repatha/ })).toHaveAttribute("aria-pressed", "true");
  await tabs.getByRole("button", { name: /Ozempic/ }).click();
  await expect(pa(page).getByText(/^Approved/).last()).toBeVisible();
  await patient(page, "Priya Nair").click();
  await expect(pa(page).getByText("For Priya Nair", { exact: false })).toBeVisible();
  await page.getByRole("main").getByRole("button", { name: /^Aimovig/ }).click();
  await expect(button(page, "Start appeal")).toBeVisible();
  await button(page, "Back").click();
  await patient(page, "Hannah Lee").click();
  await expect(pa(page).getByText("No prior authorizations")).toBeVisible();
  expect(await faxes.count()).toBe(count);
  await patient(page, "Hannah Lee").click();
  await expect(pa(page).getByRole("region", { name: "Needs work" })).toBeVisible();
});

test("a patient can be found and their full history read", async ({ page }) => {
  await page.getByLabel("Search patients").fill("asthma");
  await expect(page.getByRole("list", { name: "Patients" }).getByRole("button")).toHaveCount(1);
  await patient(page, "Samuel Ortiz").click();
  await button(page, "View patient history").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Samuel Ortiz");
  await expect(page.getByText("Office visit with Dr. Okafor").first()).toBeVisible();
  await expect(page.getByText("Prior authorization denied")).toBeVisible();
  await button(page, "All patients").click();
  await expect(patient(page, "Samuel Ortiz")).toHaveAttribute("aria-expanded", "true");
});

test("a finished packet for another patient can be submitted", async ({ page }) => {
  await patient(page, "Grace Thompson").click();
  await pa(page).getByRole("button", { name: "Submit to payer" }).click();
  await button(page, "Deny").click();
  await button(page, "Start appeal").click();
  await expect(pa(page).getByLabel("Appeal letter")).toHaveValue(/Grace Thompson/);
});

test("the arrows open and close each side panel", async ({ page }) => {
  await openFaxes(page);
  await expect(button(page, /^Open Payer request/)).toBeVisible();
  await button(page, "Open prior authorization").click();
  await expect(pa(page).getByRole("region", { name: "Needs work" })).toBeVisible();
  await button(page, "Close faxes").click();
  await expect(button(page, /^Open Payer request/)).toBeHidden();
  await button(page, "Close prior authorization").click();
  await expect(pa(page).getByRole("region", { name: "Needs work" })).toBeHidden();
});

test("the app shows one side panel at a time, and the user can open both", async ({ page }) => {
  const [closeFaxes, closePa] = [button(page, "Close faxes"), button(page, "Close prior authorization")];
  await openFaxes(page);
  await openMaya(page);
  await expect(closePa).toBeVisible();
  await expect(button(page, "Open faxes")).toBeVisible();
  await openFaxes(page);
  await expect(closePa).toBeVisible();
  await patient(page, "Marcus Chen").click();
  await expect(button(page, "Open faxes")).toBeVisible();
  await button(page, "View patient history").click();
  await button(page, /Payer request for information/).click();
  await expect(closeFaxes).toBeVisible();
  await expect(button(page, "Open prior authorization")).toBeVisible();
  await button(page, "Make wider").click();
  await button(page, "Open prior authorization").click();
  await expect(closeFaxes).toBeVisible();
  await expect(closePa).toBeVisible();
});

test("a request goes out, comes back and is attached across the two panels", async ({ page }) => {
  const faxes = panel(page, "Faxes");
  await openMaya(page);
  await button(page, "Request HbA1c from lab").click();
  await expect(faxes.getByText("Fax sent and delivered", { exact: false })).toBeVisible();
  await expect(button(page, "Open prior authorization")).toBeVisible();
  await button(page, "Back to prior authorization").click();
  await expect(button(page, "Open faxes")).toBeVisible();
  await expect(pa(page).getByText("Request delivered, awaiting reply")).toBeVisible();
  await button(page, "Open request in Faxes").click();
  await button(page, "Simulate reply").click();
  await expect(faxes.getByRole("heading", { name: "Lab report: HbA1c" })).toBeVisible();
  /* Both panels stay open while the reply is compared with the criterion. */
  await expect(button(page, "Close prior authorization")).toBeVisible();
  await expect(faxes.getByText("Payer asks:", { exact: false })).toBeVisible();
  /* The patient list steps back, the result is in view, and there is one place to attach. */
  await expect(page.getByRole("list", { name: "Patients" }).getByText("DOB", { exact: false })).toHaveCount(0);
  await expect(button(page, /^Attach/)).toHaveCount(1);
  await button(page, "Attach to prior authorization").click();
  await expect(button(page, "Open faxes")).toBeVisible();
  await expect(pa(page).getByRole("button", { name: "Faxed reply" })).toBeVisible();
  await expect(pa(page).getByText("3 of 4 met")).toBeVisible();
});

test("records requested for another patient return to that patient", async ({ page }) => {
  await openFaxes(page);
  await button(page, /^Open Outside records request/).click();
  await button(page, "Simulate reply").click();
  await button(page, "Attach to prior authorization").click();
  await expect(pa(page).getByText("For Priya Nair", { exact: false })).toBeVisible();
  await expect(pa(page).getByText("3 of 4 met")).toBeVisible();
  await expect(button(page, "Open faxes")).toBeVisible();
});

test("an arrow bar resizes its panel by drag or keyboard, and closes only on a click", async ({ page }) => {
  await openFaxes(page);
  const panel = page.getByRole("complementary", { name: "Faxes" });
  const bar = button(page, "Close faxes");
  const width = async () => Math.round((await panel.boundingBox()).width);
  await expect.poll(width).toBeGreaterThan(440);
  await settled(panel);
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
  await button(page, /^Step therapy: metformin/).click();
  await button(page, "Fill history, 120 days").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Metformin 1000 mg");
  await expect(page.getByRole("region", { name: "Fill history" })).toContainText("Nov 13, 2026");
});

test("the guide can be hidden, shown again, and reset", async ({ page }) => {
  await button(page, "Hide guide").click();
  await expect(guide(page)).toHaveCount(0);
  await button(page, "Show guide").click();
  await openMaya(page);
  await attachLab(page);
  await button(page, "Reset demo").click();
  await expect(guide(page)).toContainText("Step 1 of 8");
});

const main = (page) => page.getByRole("main");
const rows = (page) => page.getByRole("list", { name: "Patients" }).getByRole("listitem");

test("the list shows what to work on next", async ({ page }) => {
  await expect(patient(page, "Maya Alvarez")).toContainText("Missing: Recent HbA1c");
  await expect(patient(page, "Walter Briggs")).toContainText("Renew by Jan 14, 2027");
  await button(page, /^Waiting/).click();
  await expect(rows(page)).toHaveCount(2);
  await button(page, /^All/).click();
  await patient(page, "Elena Rossi").click();
  await expect(pa(page).getByRole("button", { name: /^MRI/ }).first()).toHaveAttribute("aria-pressed", "true");
  await button(page, "All 11").click();
  await expect(rows(page)).toHaveCount(11);
  await expect(rows(page).first()).toContainText("Angela Brooks");
  await expect(patient(page, "Priya Nair")).toContainText("1 more open request");
});

test("a color bar shows how each patient stands, and follows the work", async ({ page }) => {
  await expect(page.getByTitle("10 need action")).toBeVisible();
  const bar = (name) => rows(page).filter({ hasText: name }).locator("[data-level]");
  const levels = { "Marcus Chen": "bad", "Grace Thompson": "info", "Maya Alvarez": "gap", "Hannah Lee": "ok" };
  for (const [name, level] of Object.entries(levels)) await expect(bar(name)).toHaveAttribute("data-level", level);
  await patient(page, "Grace Thompson").click();
  await pa(page).getByRole("button", { name: "Submit to payer" }).click();
  await expect(bar("Grace Thompson")).toHaveAttribute("data-level", "plain");
  await patient(page, "Grace Thompson").click();
  await button(page, /^Urgent/).click();
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).first()).toContainText("Respond to payer today");
});

test("with no patient open, prior authorization lists every request by priority", async ({ page }) => {
  await button(page, "Open prior authorization").click();
  const todo = pa(page).getByRole("listitem");
  await expect(todo.first()).toContainText("Angela Brooks");
  await expect(todo.first()).toContainText("Respond to payer today");
  await expect(pa(page).getByRole("region", { name: "Complete" })).toContainText("Nothing left to do");
  await todo.filter({ hasText: "Aimovig" }).getByRole("button").click();
  await expect(patient(page, "Priya Nair")).toHaveAttribute("aria-expanded", "true");
  await expect(button(page, "Start appeal")).toBeVisible();
  await button(page, "All requests").click();
  await expect(todo.first()).toContainText("Angela Brooks");
});

test("a payer's question is answered from Faxes", async ({ page }) => {
  await patient(page, "Marcus Chen").click();
  await button(page, "Respond in Faxes").click();
  await button(page, "Send requested records").click();
  await expect(button(page, "Open faxes")).toBeVisible();
  await expect(button(page, "Respond in Faxes")).toHaveCount(0);
  await expect(patient(page, "Marcus Chen")).toContainText("Decision expected Dec 11, 2026");
});

test("an approval that ends soon can be renewed", async ({ page }) => {
  await patient(page, "Walter Briggs").click();
  await button(page, "Start renewal").click();
  await expect(pa(page).getByText("3 of 4 met")).toBeVisible();
  await expect(pa(page).getByText("Current authorization")).toBeVisible();
  await sign(page, "Documented benefit on current therapy");
  await expect(pa(page).getByRole("button", { name: "Submit to payer" })).toBeEnabled();
});

test("a denial can be overturned by a peer-to-peer", async ({ page }) => {
  await patient(page, "Samuel Ortiz").click();
  await expect(pa(page).getByText(/Appeal by Jun 2, 2027/)).toBeVisible();
  await button(page, "Request peer-to-peer").click();
  await button(page, "Overturned").click();
  await expect(pa(page).getByRole("button", { name: "Notify pharmacy" })).toBeVisible();
});

test("an imaging order goes from submission to scheduling", async ({ page }) => {
  await patient(page, "Elena Rossi").click();
  await button(page, "Expedited").click();
  await pa(page).getByRole("button", { name: "Submit to payer" }).click();
  await button(page, "Approve", { exact: true }).click();
  await pa(page).getByRole("button", { name: "Release to scheduling" }).click();
  await pa(page).getByRole("button", { name: "Notify patient" }).click();
  await expect(pa(page).getByText("Approved and closed")).toBeVisible();
  await openFaxes(page);
  await button(page, /^Completed/).click();
  await expect(button(page, /^Open Approval letter/)).toBeVisible();
});

test("every medication of every patient opens", async ({ page }) => {
  for (const name of ["Maya Alvarez", "Marcus Chen", "Grace Thompson", "Samuel Ortiz", "Priya Nair", "Elena Rossi", "Walter Briggs", "Hannah Lee", "Robert Hayes", "Denise Carter", "Angela Brooks"]) {
    await patient(page, name).click();
    const meds = main(page).getByRole("region", { name: "Medications" }).getByRole("button", { name: /^(?!Add)/ });
    const n = await meds.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      await meds.nth(i).click();
      await expect(main(page).getByText(`Medication for ${name}`)).toBeVisible();
      await button(page, "Back").click();
    }
  }
});

test("an edit shows everywhere the medication appears", async ({ page }) => {
  await openMaya(page);
  await main(page).getByRole("button", { name: /^Mounjaro/ }).click();
  await main(page).getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Drug and strength").fill("Mounjaro 5 mg/0.5 mL");
  await button(page, "Save").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mounjaro 5 mg/0.5 mL");
  await expect(pa(page).getByRole("button", { name: "Mounjaro 5 mg/0.5 mL" })).toBeVisible();
  await button(page, "Undo").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mounjaro 2.5 mg/0.5 mL");
});

test("the demo starts over an hour after the last change", async ({ page }) => {
  const urgent = page.locator("button[aria-pressed]").filter({ hasText: /^Urgent/ });
  const answer = async () => {
    await openFaxes(page);
    await button(page, /^Open Payer request for information/).click();
    await button(page, "Send requested records").click();
    await expect(urgent).toHaveText(/Urgent\s*1/);
  };
  const age = (minutes) => page.evaluate((m) => {
    const saved = JSON.parse(localStorage.getItem("authcare-demo"));
    localStorage.setItem("authcare-demo", JSON.stringify({ ...saved, changedAt: Date.now() - m * 60000 }));
  }, minutes);
  await answer();
  /* Reloading does not count as a change, so it does not extend the hour. */
  await age(50);
  await page.reload();
  await expect(urgent).toHaveText(/Urgent\s*1/);
  expect(await page.evaluate(() => Date.now() - JSON.parse(localStorage.getItem("authcare-demo")).changedAt)).toBeGreaterThan(49 * 60000);
  await age(61);
  await page.reload();
  await expect(urgent).toHaveText(/Urgent\s*2/);
  /* The same goes for a tab that was left open. */
  await answer();
  await age(61);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(urgent).toHaveText(/Urgent\s*2/);
});
test("a result entered by hand completes the request, and survives a reload", async ({ page }) => {
  await openMaya(page);
  await button(page, "Enter result").click();
  await button(page, "Save").click();
  await expect(page.getByText("Result is required")).toBeVisible();
  await page.getByLabel("Result", { exact: true }).fill("7.9%");
  await button(page, "Save").click();
  await expect(guide(page)).toContainText("Step 4 of 8");
  await page.reload();
  await openMaya(page);
  await expect(guide(page)).toContainText("Step 4 of 8");
  await button(page, "Reset demo").click();
  await openMaya(page);
  await expect(guide(page)).toContainText("Step 1 of 8");
});

test("a request can start from a medication that has none", async ({ page }) => {
  await patient(page, "Walter Briggs").click();
  await main(page).getByRole("button", { name: /^Metoprolol/ }).click();
  await button(page, "Start prior authorization").click();
  await expect(pa(page).getByText("3 of 4 met")).toBeVisible();
  await sign(page, "Stable on current therapy");
  await pa(page).getByRole("button", { name: "Submit to payer" }).click();
  await button(page, "Approve", { exact: true }).click();
  await expect(pa(page).getByText(/^Approved/).last()).toBeVisible();
});

test("records can be removed, restored, refilled and found by search", async ({ page }) => {
  await page.getByLabel("Search patients").fill("atorvastatin");
  const hits = page.getByRole("region", { name: /^Chart results/ });
  await expect(hits.getByRole("button", { name: /^Atorvastatin/ }).first()).toBeVisible();
  await hits.getByRole("button", { name: /^Atorvastatin.*Walter Briggs/ }).click();
  await button(page, "Send refill to pharmacy").click();
  await expect(page.getByRole("region", { name: "Sent to pharmacy" })).toContainText("Dec 8, 2026");
  await button(page, "Remove").click();
  await expect(main(page).getByRole("button", { name: /^Atorvastatin/ })).toHaveCount(0);
  await button(page, "Undo").last().click();
  await expect(main(page).getByRole("button", { name: /^Atorvastatin/ })).toBeVisible();
});

test("a new patient can be added and given a record", async ({ page }) => {
  await button(page, "New patient").click();
  await page.getByLabel("Patient name").fill("Test Person");
  await page.getByLabel("Date of birth").fill("1980-01-02");
  await page.getByLabel("MRN").fill("MRN-1");
  await button(page, "Save").click();
  await expect(patient(page, "Test Person")).toHaveAttribute("aria-expanded", "true");
  await button(page, "Add medication").click();
  await page.getByLabel("Drug and strength").fill("Example 10 mg");
  await page.getByLabel("Sig").fill("1 tablet daily");
  await page.getByLabel("Quantity").fill("30 tablets / 30 days");
  await button(page, "Save").click();
  await button(page, "Start prior authorization").click();
  await expect(pa(page).getByText("0 of 4 met")).toBeVisible();
});

test("faxes and the audit log lead to the records", async ({ page }) => {
  await openFaxes(page);
  await button(page, "New fax").click();
  await page.getByLabel("Subject").fill("Medication list");
  await page.getByLabel("Message").fill("Please send the current list.");
  await button(page, /^Send fax/).click();
  await expect(button(page, /^Open Medication list/)).toBeVisible();
  await button(page, /^Open Patient call/).click();
  await button(page, "Open Maya Alvarez").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Maya Alvarez");
  await page.getByLabel("Search patients").fill("metformin");
  await page.getByRole("region", { name: /^Chart results/ }).getByRole("button", { name: /^Metformin.*Maya/ }).click();
  await button(page, "Send refill to pharmacy").click();
  await button(page, "Audit log").click();
  await page.getByRole("dialog").getByRole("button", { name: "Maya Alvarez, Metformin 1000 mg" }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Metformin 1000 mg");
  const download = page.waitForEvent("download");
  await main(page).getByRole("button", { name: "Maya Alvarez" }).click();
  await button(page, "Export FHIR").click();
  expect((await download).suggestedFilename()).toBe("maya-alvarez-fhir.json");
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

test("the lists can be narrowed to one owner", async ({ page }) => {
  await main(page).getByLabel("Show requests owned by").selectOption("Nina Flores");
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText("Surgery Dec 18, 2026");
  await button(page, "Open prior authorization").click();
  await expect(pa(page).getByRole("listitem")).toHaveCount(2);
  await pa(page).getByLabel("Show requests owned by").selectOption("My requests");
  await expect(rows(page).filter({ hasText: "Denise Carter" })).toHaveCount(0);
  await expect(rows(page).first()).toContainText("yours");
});

test("a close surgery date asks for the signature, and the provider reads the evidence first", async ({ page }) => {
  await patient(page, "Denise Carter").click();
  await expect(pa(page).getByRole("region", { name: "Follow-up" })).toContainText("Surgery planned");
  await button(page, "Remind Dr. Whitfield", { exact: true }).click();
  await expect(pa(page).getByText("Reminder sent Dec 8")).toBeVisible();
  await button(page, /^Provider view/).click();
  await expect(page.getByText("Surgery planned for Dec 18, 2026.")).toBeVisible();
  await button(page, /^View Progress note/).click();
  await expect(page.getByRole("region", { name: /^Source: Progress note/ })).toContainText("Pain limits walking to one block");
});

test("the provider can open the attached fax before signing", async ({ page }) => {
  await openMaya(page);
  await attachLab(page);
  await button(page, "Send to Dr. Okafor to sign").click();
  await button(page, /^Provider view/).click();
  await button(page, "View Faxed reply").click();
  await expect(page.getByRole("img", { name: /Laboratory Report/ })).toBeVisible();
  await button(page, "View Fill history, 120 days").click();
  await expect(page.getByRole("region", { name: /^Source: Fill history/ })).toContainText("Nov 13, 2026, 30 days");
});

test("an appeal warns when a cited record is left out", async ({ page }) => {
  await patient(page, "Priya Nair").click();
  await main(page).getByRole("button", { name: /^Aimovig/ }).click();
  await expect(pa(page).getByText("4 of 5 accepted")).toBeVisible();
  await expect(pa(page).getByRole("region", { name: "Denial" })).toContainText("The payer now asks for Step therapy: second preventive");
  await button(page, "Start appeal").click();
  const form = pa(page).getByRole("region", { name: "Appeal" });
  await expect(form.getByText("Records to enclose, 3 selected")).toBeVisible();
  await form.getByRole("checkbox", { name: /cited in the letter/ }).first().uncheck();
  await expect(form.getByRole("status")).toContainText("not enclosed");
});
