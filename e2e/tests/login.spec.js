import { test, expect, book, expirableLogin } from "./fixtures.js";

async function openWithLogin(open, path) {
  const page = await open("about:blank");
  const login = await expirableLogin(page);
  await page.goto(path);
  return { page, login };
}

async function logInFromNotice(page) {
  const newTab = page.waitForEvent("popup");
  await page.getByRole("alert").getByRole("link", { name: "Log in again" }).click();
  await (await newTab).waitForLoadState();
}

test("following a link after the login expires logs in, then opens that page", async ({ api, open }) => {
  await api.addRecipe(book);
  const { page, login } = await openWithLogin(open, "/recipes");
  await expect(page.getByText(book.name)).toBeVisible();
  login.expired = true;
  await page.getByText(book.name).click();
  await expect(page.getByRole("heading", { name: book.name })).toBeVisible();
  expect(login.pagesOpened).toEqual(["/recipes/book"]);
});

test("a change to the plan is saved after logging in again", async ({ api, open }) => {
  const { page, login } = await openWithLogin(open, "/plan");
  const day = page.locator(".day-today");
  await expect(day).toBeVisible();
  login.expired = true;
  await day.click();
  await page.getByRole("dialog").getByLabel("Notes").fill("Soup");
  await page.keyboard.press("Escape");
  await expect(page.getByText("isn't saved yet")).toBeVisible();

  await page.getByRole("link", { name: "Recipes", exact: true }).click();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  expect(login.pagesOpened).toEqual([]);

  await logInFromNotice(page);
  await expect.poll(async () => Object.values(await api.plan())).toEqual([{ recipe: {}, notes: "Soup" }]);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "Recipes" })).toBeVisible();
  await expect(page.getByText("Your login has expired")).toBeHidden();
});

test("an edited recipe can be saved after logging in again", async ({ api, open }) => {
  await api.addRecipe(book);
  const { page, login } = await openWithLogin(open, "/recipes/book");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Recipe name").fill("Edited");
  login.expired = true;
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("The recipe wasn't saved")).toBeVisible();
  await logInFromNotice(page);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Edited" })).toBeVisible();
  expect((await api.recipe("book")).name).toBe("Edited");
});

test("coming back to a page after the login expires says so", async ({ open }) => {
  const { page, login } = await openWithLogin(open, "/");
  await expect(page.getByText("Nothing planned for today")).toBeVisible();
  login.expired = true;
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByText("Your login has expired")).toBeVisible();
  await logInFromNotice(page);
  await expect(page.getByText("Your login has expired")).toBeHidden();
});

test("a login that is always refused doesn't reload forever", async ({ open }) => {
  const page = await open("about:blank");
  let pagesOpened = 0;
  await page.route("**/*", (route) => {
    pagesOpened += route.request().isNavigationRequest() ? 1 : 0;
    return route.request().url().includes("/api/") ? route.fulfill({ status: 401 }) : route.continue();
  });
  await page.goto("/recipes");
  await expect(page.getByText("Your login has expired")).toBeVisible();
  await page.waitForTimeout(1500);
  expect(pagesOpened).toBe(1);
});

test("a page that can't be loaded can be tried again", async ({ open }) => {
  const page = await open("/");
  await page.route("**/api/v1/recipes", (route) => route.abort());
  await page.getByRole("link", { name: "Recipes", exact: true }).click();
  await expect(page.getByRole("heading", { name: "This page couldn't be loaded" })).toBeVisible();
  await page.unroute("**/api/v1/recipes");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("No recipes found")).toBeVisible();
});

test("a recipe that doesn't exist says so", async ({ open }) => {
  const page = await open("/recipes/missing");
  await expect(page.getByText("That page does not exist")).toBeVisible();
});
