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
