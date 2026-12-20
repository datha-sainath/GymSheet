import { test, expect } from "@playwright/test";
for (const width of [1280, 375]) {
  test("Workout and recovery at " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 850 });
    await page.clock.setFixedTime(new Date(2026, 11, 20, 12));
    await page.goto("/");
    const button = (name) => page.getByRole("button", { name, exact: true });
    const field = (name) => page.getByLabel(name, { exact: true });
    await expect(page.locator("h1")).toHaveText("Rest Day");
    await page.screenshot({ path: info.outputPath("rest.png") });
    await button("Morning walk").click();
    await expect(field("Steps")).toHaveValue("2500");
    await page.locator(".next").click();
    await expect(page.locator("article")).toHaveCount(7);
    await page.screenshot({ path: info.outputPath("workout.png") });
    await field("Set 1 kg").fill("12.5");
    await field("Set 1 reps").fill("11");
    await button("Complete set 1").click();
    await button("Add set").click();
    await expect(page.locator(".ringbox")).toContainText("1 / 8 sets");
    await button("Remove").click();
    await page.reload();
    await expect(field("Steps")).toHaveValue("2500");
    await button("Calendar").click();
    await button("2026-12-21 Upper Body").click();
    await expect(field("Set 1 kg")).toHaveValue("12.5");
    await expect(field("Set 1 reps")).toHaveValue("11");
    await button("Complete set 1").click();
    await expect(page.locator(".ringbox")).toContainText("0 / 7 sets");
    await button("Complete set 1").click();
    await button("Settings").click();
    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: "Export" }).click();
    const path = await (await download).path();
    await button("Close").click();
    await field("Set 1 kg").fill("99");
    await button("Settings").click();
    page.once("dialog", (dialog) => dialog.accept());
    await page.locator("input[type=file]").setInputFiles(path);
    await button("Close").click();
    await expect(field("Set 1 kg")).toHaveValue("12.5");
    await button("Next").click();
    await expect(page.locator(".rows")).toContainText("12.5 × 11");
    await button("Settings").click();
    await page.locator("select").selectOption("full");
    await button("Close").click();
    for (const [i, total] of [16, 17, 16, 16, 18].entries()) {
      await page.locator(".dates button").nth(i).click();
      await expect(page.locator(".ringbox")).toContainText(
        "0 / " + total + " sets",
      );
      await expect(page.locator("article")).toHaveCount(7);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    await button("Progress").click();
    await expect(page.locator("main")).toContainText("1 set");
  });
}
test("Edit recurring workout without moving set history", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.clock.setFixedTime(new Date(2026, 11, 21, 12));
  await page.goto("/");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.getByLabel("Set 1 kg").fill("22");
  await click("Edit workout");
  await click("Move down Machine Chest Press");
  await click("Delete Seated Cable Row");
  await click("Add exercise");
  await page.getByLabel("Exercise name").fill("Farmer walk");
  await page.getByLabel("Tracking").selectOption("sec");
  await page.getByLabel("Apply changes to").selectOption("weekly");
  await click("Save workout");
  await page.reload();
  await expect(page.locator("article")).toHaveCount(7);
  await expect(page.locator("article").last()).toContainText("Farmer walk");
  await page.locator(".exercise").nth(1).click();
  await expect(page.getByLabel("Set 1 kg")).toHaveValue("22");
  await click("Next");
  await page.locator(".exercise").last().click();
  await expect(page.getByLabel("Set 1 sec")).toBeVisible();
  await click("Edit workout");
  await click("Farmer walk");
  await page.getByLabel("Exercise name").fill("Hold");
  await click("Save workout");
  await expect(page.locator("article").last()).toContainText("Hold");
  await click("Next");
  await expect(page.locator("article").last()).toContainText("Farmer walk");
});
test("Two signed-in devices and a separate guest journal", async ({
  browser,
}) => {
  const phone = await browser.newPage({
    viewport: { width: 375, height: 760 },
  });
  const laptop = await browser.newPage();
  let revision = 0,
    data;
  for (const device of [phone, laptop]) {
    await device.route("**/api/account*", async (route) => {
      const request = route.request();
      if (request.method() === "PUT") {
        const body = request.postDataJSON();
        if (body.revision !== revision) return route.fulfill({ status: 409 });
        data = body.data;
        return route.fulfill({ json: { revision: ++revision } });
      }
      if (new URL(request.url()).searchParams.get("rev") === String(revision))
        return route.fulfill({ status: 204 });
      return route.fulfill({
        json: {
          user: "fixture",
          email: "fixture@example.invalid",
          revision,
          data,
        },
      });
    });
    await device.goto("/");
    await expect(device.getByRole("button", { name: "Account" })).toBeVisible();
  }
  await phone.getByLabel("Body weight").fill("71.5");
  await expect.poll(() => revision).toBe(1);
  await laptop.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(laptop.getByLabel("Body weight")).toHaveValue("71.5");
  expect(
    await laptop.evaluate(() => localStorage.getItem("gym-sheet-v1")),
  ).not.toContain("71.5");
  await laptop.getByLabel("Steps", { exact: true }).fill("5017");
  await expect.poll(() => revision).toBe(2);
  await phone.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(phone.getByLabel("Steps", { exact: true })).toHaveValue("5017");
  await phone.close();
  await laptop.close();
});
test("iPhone header, controls and sheets", async ({ page }, info) => {
  await page.clock.setFixedTime(new Date(2026, 11, 21, 12));
  await page.goto("/");
  const button = (name) => page.getByRole("button", { name, exact: true });
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    const fits = async () =>
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    await fits();
    const signIn = button("Sign in");
    await expect(signIn.locator("img")).toBeVisible();
    const rect = await signIn.boundingBox();
    expect(rect.x + rect.width).toBeGreaterThan(width - 36);
    expect(rect.height).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: info.outputPath(width + "-home.png") });
    await signIn.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await button("Close").click();
    await button("Edit workout").click();
    await button("Machine Chest Press").click();
    await expect(page.getByLabel("Exercise name")).toHaveCSS(
      "font-size",
      "16px",
    );
    await page.screenshot({ path: info.outputPath(width + "-editor.png") });
    await button("Close").click();
    await button("Calendar").click();
    await fits();
    await button("Workout").click();
  }
});
