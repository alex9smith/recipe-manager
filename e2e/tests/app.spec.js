import { test, expect, book, expirableLogin } from "./fixtures.js";

// Hides the page for ten minutes, as if someone used another app.
async function leave(page, whileAway) {
  const setHidden = (hidden) =>
    page.evaluate((value) => {
      Object.defineProperty(document, "hidden", { value, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await setHidden(true);
  await page.clock.fastForward("10:00");
  await whileAway();
  await setHidden(false);
}

test("can be installed", async ({ page, request }) => {
  await page.goto("/");
  // Chrome's own opinion of whether the site can be installed.
  const session = await page.context().newCDPSession(page);
  const { errors, url } = await session.send("Page.getAppManifest");
  expect(errors).toEqual([]);
  expect(url).toMatch(/manifest\.webmanifest$/);
  const { installabilityErrors } = await session.send("Page.getInstallabilityErrors");
  // Tests run in a private window, which can't install anything.
  expect(
    installabilityErrors.map(({ errorId }) => errorId).filter((id) => id !== "in-incognito")
  ).toEqual([]);

  const response = await request.get("/manifest.webmanifest");
  expect(response.headers()["content-type"]).toContain("application/manifest+json");
  const { icons } = await response.json();
  for (const src of [...icons.map((icon) => icon.src), "/apple-touch-icon.png"]) {
    expect((await request.get(src)).headers()["content-type"], src).toBe("image/png");
  }
});

test("gets new recipes after a while away", async ({ api, open }) => {
  const page = await open("about:blank");
  await page.clock.install();
  await page.goto("/recipes");
  await expect(page.getByText("No recipes found")).toBeVisible();
  await leave(page, async () => {
    await api.addRecipe(book);
    await expect(page.getByText(book.name)).toBeHidden();
  });
  await expect(page.getByText(book.name)).toBeVisible();
});

test("coming back with an expired login keeps an unfinished edit", async ({ api, open }) => {
  await api.addRecipe(book);
  const page = await open("about:blank");
  const login = await expirableLogin(page);
  await page.clock.install();
  await page.goto("/recipes/book");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Recipe name").fill("Edited");
  await leave(page, async () => {
    login.expired = true;
  });
  await page.waitForTimeout(1000);
  await expect(page.getByLabel("Recipe name")).toHaveValue("Edited");
  expect(login.pagesOpened).toEqual([]);
});

test("an installed app logs in again in its own window", async ({ open }) => {
  const page = await open("about:blank");
  const login = await expirableLogin(page);
  await page.addInitScript(() => {
    const matchMedia = window.matchMedia.bind(window);
    window.matchMedia = (query) =>
      query === "(display-mode: standalone)" ? { matches: true } : matchMedia(query);
  });
  await page.goto("/");
  await expect(page.getByText("Nothing planned for today")).toBeVisible();
  login.expired = true;
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await page.getByRole("alert").getByRole("link", { name: "Log in again" }).click();
  await expect(page.getByText("Nothing planned for today")).toBeVisible();
  await expect(page.getByText("Your login has expired")).toBeHidden();
  expect(page.context().pages()).toHaveLength(1);
});
