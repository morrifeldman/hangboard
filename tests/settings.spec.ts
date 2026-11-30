import { test, expect } from "@playwright/test";

test("settings: sections render and an unsaved Mountain Project URL guards leaving", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Backup and restore" })).toBeVisible();
  await expect(page.getByTestId("settings-mountain-project")).toBeVisible();

  await page.getByTestId("settings-mp-url").fill("https://example.com/ticks.csv");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByText("Leave without saving?")).toBeVisible();
  await page.getByRole("button", { name: "Discard and leave" }).click();
  await expect(page.getByTestId("settings-mountain-project")).toHaveCount(0);
});

test("settings: picking a Mountain Project search result fills in its tick export", async ({ page }) => {
  await page.route("**/api/search-mp-users?*", (route) =>
    route.fulfill({
      json: {
        results: {
          Users: [
            '<a href="https://www.mountainproject.com/user/111/ada-climber?search=1">' +
              '<div class="text-truncate">Ada Climber</div><div class="small">Bishop, CA</div></a>',
            '<a href="https://www.mountainproject.com/user/222/ada-other?search=1">' +
              '<div class="text-truncate">Ada Other</div><div class="small"></div></a>',
          ],
        },
      },
    }),
  );
  await page.goto("/settings");
  await page.getByTestId("settings-mp-search").fill("Ada");
  await page.getByTestId("settings-mp-search-submit").click();
  await expect(page.getByTestId("settings-mp-result")).toHaveCount(2);
  await expect(page.getByTestId("settings-mp-results")).toContainText("Bishop, CA");

  await page.getByTestId("settings-mp-result").first().click();
  await expect(page.getByTestId("settings-mp-url")).toHaveValue(
    "https://www.mountainproject.com/user/111/ada-climber/tick-export",
  );
  await expect(page.getByTestId("settings-mp-result").first()).toHaveAttribute("aria-pressed", "true");
});

test("settings: a backup downloads", async ({ page }) => {
  await page.goto("/settings");
  const download = page.waitForEvent("download");
  await page.getByTestId("settings-backup").click();
  expect((await download).suggestedFilename()).toMatch(/^cairn-backup-\d{4}-\d{2}-\d{2}\.json$/);
});

const EIGHT_A_CSV = [
  "route_boulder,name,location_name,sector_name,area_name,country_code,date,type,sub_type,rating,project,tries,repeats,difficulty,perceived_hardness,comment,height,recommended,sits",
  "ROUTE,Eight A Test One,Ghost Kitchen,Main,Kalymnos,GR,2024-08-31 12:00:00,os,,5,0,1,0,6c,0,,25,0,0",
  "ROUTE,Eight A Test Two,Ghost Kitchen,Main,Kalymnos,GR,2024-09-01 12:00:00,rp,,4,0,3,0,7a+,0,,25,0,0",
].join("\n");

test("settings: an 8a.nu upload adds to Mountain Project climbs and can be removed", async ({ page }) => {
  await page.goto("/pyramid?test");
  await page.evaluate(() =>
    (window as unknown as { __seedSyntheticClimbs: (s?: string) => Promise<unknown> }).__seedSyntheticClimbs("default"),
  );
  // The pyramid's route count, once the climbs have loaded (it reads 0 before).
  const outdoorRoutes = () => {
    const count = page.getByTestId("pyramid-count");
    return count.locator("span");
  };
  await page.goto("/pyramid");
  await expect(outdoorRoutes()).not.toHaveText("0");
  const before = Number(await outdoorRoutes().textContent());

  await page.goto("/settings");
  const section = page.getByTestId("settings-8a");
  await expect(section.getByRole("heading", { name: "8a.nu" })).toBeVisible();

  // Something that isn't an 8a.nu export changes nothing.
  await page.getByTestId("settings-8a-input").setInputFiles({
    name: "ticks.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("Date,Route,Rating\n2024-01-01,X,5.10a\n"),
  });
  await expect(page.getByTestId("settings-8a-error")).toContainText("isn't an 8a.nu logbook export");
  await expect(page.getByTestId("settings-8a-remove")).toBeDisabled();

  await page.getByTestId("settings-8a-input").setInputFiles({
    name: "logbook.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(EIGHT_A_CSV),
  });
  await expect(page.getByTestId("settings-8a-status")).toHaveText("Imported 2 climbs.");
  await expect(page.getByTestId("settings-8a-count")).toHaveText("2 8a.nu climbs.");
  await page.goto("/pyramid");
  await expect(outdoorRoutes()).toHaveText(String(before + 2));

  await page.goto("/settings");
  const remove = page.getByTestId("settings-8a-remove");
  await remove.click();
  await expect(remove).toHaveText("Tap to remove");
  await remove.click();
  await expect(page.getByTestId("settings-8a-status")).toHaveText("Removed your 8a.nu climbs.");
  await expect(page.getByTestId("settings-8a-count")).toHaveCount(0);
  await page.goto("/pyramid");
  await expect(outdoorRoutes()).toHaveText(String(before));

  await page.goto("/pyramid?test");
  await page.evaluate(() =>
    (window as unknown as { __clearSyntheticClimbs: () => Promise<unknown> }).__clearSyntheticClimbs(),
  );
});

test("settings: an ascent on both 8a.nu and Mountain Project shows once, whichever was imported first", async ({ page }) => {
  // Shares "Eight A Test One" on 2024-08-31 with EIGHT_A_CSV.
  const mpCsv = [
    "Date,Route,Rating,Notes,URL,Pitches,Location,Style,Lead Style,Route Type",
    "2024-08-31,Eight A Test One,5.11a,,,1,Greece > Kalymnos > Ghost Kitchen,Lead,Onsight,Sport",
    "2024-08-30,Mountain Project Only,5.10a,,,1,Greece > Kalymnos > Ghost Kitchen,Lead,Redpoint,Sport",
  ].join("\n");
  const upload = (input: string, name: string, csv: string) =>
    page.locator(input).setInputFiles({ name, mimeType: "text/csv", buffer: Buffer.from(csv) });
  const mpInput = '[data-testid="settings-mountain-project"] input[type="file"]';
  const eightAInput = '[data-testid="settings-8a-input"]';
  const expectRoutes = async (n: number) => {
    await page.goto("/pyramid");
    await expect(page.getByTestId("pyramid-count").locator("span")).toHaveText(String(n));
    await page.goto("/settings");
  };
  const hiddenOne = "1 8a.nu climb, plus 1 hidden as already on Mountain Project.";

  // 8a.nu first, then Mountain Project.
  await page.goto("/settings");
  await upload(eightAInput, "logbook.csv", EIGHT_A_CSV);
  await expect(page.getByTestId("settings-8a-count")).toHaveText("2 8a.nu climbs.");
  await upload(mpInput, "ticks.csv", mpCsv);
  await expect(page.getByTestId("settings-mp-status")).toHaveText("Imported 2 climbs.");
  await expect(page.getByTestId("settings-8a-count")).toHaveText(hiddenOne);
  await expectRoutes(3);

  // Mountain Project already there, then 8a.nu again: the same result.
  await upload(eightAInput, "logbook.csv", EIGHT_A_CSV);
  await expect(page.getByTestId("settings-8a-status")).toHaveText(
    "Imported 1 climb. 1 more already on Mountain Project is hidden.",
  );
  await expect(page.getByTestId("settings-8a-count")).toHaveText(hiddenOne);
  await expectRoutes(3);
});
