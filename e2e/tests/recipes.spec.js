import { test, expect, book, drink, website } from "./fixtures.js";

const isoDay = (daysFromToday) => {
  const now = new Date();
  const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + daysFromToday);
  return new Date(day).toISOString().split("T", 1)[0];
};
const save = (page) => page.getByRole("button", { name: "Save", exact: true }).click();

test("add a recipe, then find it", async ({ api, open }) => {
  const page = await open("/recipes/new");
  await page.locator("#recipe-name").fill("New soup");
  await page.locator("#recipe-source-title").fill("A book");
  await page.locator("#recipe-source-page").fill("12");
  await page.getByLabel("Ingredients").fill("carrots");
  await page.getByLabel("Ingredients").press("Enter");
  await save(page);
  await expect(page.getByRole("heading", { name: "New soup" })).toBeVisible();

  const [recipe] = await api.recipes();
  expect(recipe).toMatchObject({
    name: "New soup",
    ingredients: ["carrots"],
    source: { type: "book", title: "A book", page: "12" },
  });
  await expect(page).toHaveURL(`/recipes/${recipe.id}`);
  await page.reload();
  await expect(page.getByRole("heading", { name: "New soup" })).toBeVisible();

  await api.addRecipe(website);
  await page.goto("/recipes");
  await expect(page.getByText(website.name)).toBeVisible();
  await page.getByRole("textbox").first().fill("carrots");
  await expect(page.getByText("New soup")).toBeVisible();
  await expect(page.getByText(website.name)).toBeHidden();
});

for (const recipe of [book, website, drink]) {
  test(`editing the name of a ${recipe.id} changes nothing else`, async ({ api, open }) => {
    await api.addRecipe(recipe);
    const page = await open(`/recipes/${recipe.id}`);
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await page.locator("#recipe-name").fill("Edited");
    await save(page);
    await expect(page.getByRole("heading", { name: "Edited" })).toBeVisible();
    expect(await api.recipes()).toEqual([{ ...recipe, name: "Edited" }]);
  });
}

test("change a recipe from a website to a book", async ({ api, open }) => {
  await api.addRecipe(website);
  const page = await open("/recipes/website");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.locator("#recipe-source-type").selectOption("book");
  await page.locator("#recipe-source-title").fill("Another");
  await page.locator("#recipe-source-page").fill("9");
  await save(page);
  await expect(page.getByText("Another, page 9")).toBeVisible();
  expect((await api.recipe("website")).source).toEqual({ type: "book", title: "Another", page: "9" });
});

test("a failed save says so and keeps what was typed", async ({ api, open }) => {
  await api.addRecipe(book);
  const page = await open("/recipes/book");
  const warning = page.getByText("The recipe wasn't saved");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.locator("#recipe-name").fill("Typed");
  await page.locator("#recipe-source-page").fill("not a number");
  await page.getByLabel("Ingredients").fill("pepper");
  await page.getByLabel("Ingredients").press("Enter");
  await save(page);
  await expect(warning).toBeVisible();
  await expect(page.locator("#recipe-name")).toHaveValue("Typed");
  expect(await api.recipes()).toEqual([book]);

  await page.locator("#recipe-source-page").fill("8");
  await save(page);
  await expect(page.getByRole("heading", { name: "Typed" })).toBeVisible();
  expect(await api.recipe("book")).toMatchObject({
    name: "Typed",
    ingredients: [...book.ingredients, "pepper"],
    source: { page: "8" },
  });
});

test("a failed delete says so and can be retried", async ({ api, open }) => {
  await api.addRecipe(book);
  const page = await open("/recipes/book");
  const confirm = page.getByRole("dialog").getByRole("button", { name: "Delete recipe" });
  await page.route("**/api/v1/recipes/book", (route) => route.abort());
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await confirm.click();
  await expect(page.getByText("The recipe wasn't deleted")).toBeVisible();
  await page.unroute("**/api/v1/recipes/book");
  await confirm.click();
  await expect(page).toHaveURL("/");
  expect(await api.recipes()).toEqual([]);
});

test("delete a recipe", async ({ api, open }) => {
  await api.addRecipe(book);
  const page = await open("/recipes/book");
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete recipe" }).click();
  await expect(page).toHaveURL("/");
  expect(await api.recipes()).toEqual([]);
});

test("a website recipe without an address says so", async ({ api, open }) => {
  await api.addRecipe({ ...website, source: { type: "website", address: null } });
  const page = await open("/recipes/website");
  await expect(page.getByText("no address saved")).toBeVisible();
  await expect(page.getByRole("link", { name: "Recipe link" })).toBeHidden();
});

test("remove an ingredient, and keep one that was typed but not added", async ({ api, open }) => {
  await api.addRecipe(book);
  const page = await open("/recipes/book");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByRole("button", { name: "Remove water" }).click();
  await page.getByLabel("Ingredients").fill("pepper");
  await save(page);
  await expect(page.getByRole("heading", { name: book.name })).toBeVisible();
  expect((await api.recipe("book")).ingredients).toEqual(["salt", "pepper"]);
});

test("recipes show when they were last had, and sort by it", async ({ api, open }) => {
  for (const recipe of [book, website, drink]) {
    await api.addRecipe(recipe);
  }
  await api.changePlan({
    [isoDay(-1)]: { recipe: book },
    [isoDay(-23)]: { recipe: drink },
    [isoDay(-30)]: { recipe: book },
    [isoDay(0)]: { recipe: website },
  });
  const page = await open("/recipes");
  const items = page.locator(".recipe-item");
  await expect(items).toContainText([book.name, drink.name, website.name]);
  await expect(items.nth(0)).toContainText("Last had yesterday");
  await expect(items.nth(1)).toContainText("Last had 3 weeks ago");
  await expect(items.nth(2)).not.toContainText("Last had");

  await page.getByLabel("Sort").selectOption("Longest since last had");
  await expect(items).toContainText([website.name, drink.name, book.name]);
  await items.nth(1).click();
  await expect(page.getByText("3 weeks ago")).toBeVisible();
});

test("add a recipe to the plan from its page", async ({ api, open }) => {
  await api.addRecipe(book);
  await api.changePlan({
    [isoDay(2)]: { recipe: website, notes: "With bread" },
    [isoDay(3)]: { recipe: drink },
  });
  const page = await open("/recipes/book");
  const popup = page.getByRole("dialog");
  const openPopup = () => page.getByRole("button", { name: "Add to plan" }).click();

  await openPopup();
  await expect(popup.getByRole("radio")).toHaveCount(14);
  await expect(popup.getByRole("button", { name: "Add", exact: true })).toBeDisabled();
  await popup.locator(`[value="${isoDay(1)}"]`).check();
  await popup.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Added to");

  await openPopup();
  await expect(popup.getByText(website.name)).toBeVisible();
  await popup.locator(`[value="${isoDay(2)}"]`).check();
  await popup.getByRole("button", { name: "Replace meal" }).click();
  await expect.poll(api.plan).toEqual({
    [isoDay(1)]: { recipe: book, notes: "" },
    [isoDay(2)]: { recipe: book, notes: "With bread" },
    [isoDay(3)]: { recipe: drink, notes: "" },
  });
});

test("the recipe page says so when adding to the plan fails", async ({ api, open }) => {
  await api.addRecipe(book);
  const page = await open("/recipes/book");
  const warning = page.getByText("isn't saved yet");
  await page.route("**/api/v1/plan", (route) => (route.request().method() === "PATCH" ? route.abort() : route.continue()));
  await page.getByRole("button", { name: "Add to plan" }).click();
  await page.getByRole("dialog").locator(`[value="${isoDay(0)}"]`).check();
  await page.getByRole("dialog").getByRole("button", { name: "Add", exact: true }).click();
  await expect(warning).toBeVisible();
  await expect(page.getByText("Added to")).toBeHidden();
  await page.unroute("**/api/v1/plan");
  await expect(warning).toBeHidden();
  expect((await api.plan())[isoDay(0)].recipe).toEqual(book);
});
