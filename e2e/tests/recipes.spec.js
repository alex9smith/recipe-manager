import { test, expect, book, drink, website } from "./fixtures.js";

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
    await page.getByRole("button", { name: "Edit recipe" }).click();
    await page.locator("#recipe-name").fill("Edited");
    await save(page);
    await expect(page.getByRole("heading", { name: "Edited" })).toBeVisible();
    expect(await api.recipes()).toEqual([{ ...recipe, name: "Edited" }]);
  });
}

test("change a recipe from a website to a book", async ({ api, open }) => {
  await api.addRecipe(website);
  const page = await open("/recipes/website");
  await page.getByRole("button", { name: "Edit recipe" }).click();
  await page.locator("#recipe-source-type").selectOption("book");
  await page.locator("#recipe-source-title").fill("Another");
  await page.locator("#recipe-source-page").fill("9");
  await save(page);
  await expect(page.getByText("Another, page 9")).toBeVisible();
  expect((await api.recipe("website")).source).toEqual({ type: "book", title: "Another", page: "9" });
});

test("delete a recipe", async ({ api, open }) => {
  await api.addRecipe(book);
  const page = await open("/recipes/book");
  await page.getByRole("button", { name: "Delete recipe" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete recipe" }).click();
  await expect(page).toHaveURL("/");
  expect(await api.recipes()).toEqual([]);
});
