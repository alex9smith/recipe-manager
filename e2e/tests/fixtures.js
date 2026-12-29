import { test as base, expect } from "@playwright/test";

export { expect };

export const book = {
  id: "book",
  name: "Book soup",
  ingredients: ["water", "salt"],
  tags: ["kept"],
  category: "meat",
  difficulty: "hard",
  length: "over_60",
  source: { type: "book", title: "A book", page: "7" },
};
export const website = {
  ...book,
  id: "website",
  name: "Website stew",
  category: "fish",
  source: { type: "website", address: "https://example.com/stew" },
};
export const drink = { ...book, id: "drink", name: "Lemonade", category: "drink" };

export const test = base.extend({
  // Starts each test with no recipes and an empty plan.
  api: [
    async ({ request }, use) => {
      const url = "/api/v1";
      const json = async (response) => {
        expect(response.ok(), response.url()).toBe(true);
        return response.json();
      };
      const api = {
        recipes: async () => (await json(await request.get(`${url}/recipes`))).recipes,
        recipe: async (id) => (await json(await request.get(`${url}/recipes/${id}`))).recipe,
        addRecipe: async (data) => json(await request.post(`${url}/recipes`, { data })),
        plan: async () => (await json(await request.get(`${url}/plan`))).plan,
        changePlan: async (data) => json(await request.patch(`${url}/plan`, { data })),
      };
      for (const { id } of await api.recipes()) {
        await json(await request.delete(`${url}/recipes/${id}`));
      }
      const days = Object.keys(await api.plan());
      await api.changePlan(Object.fromEntries(days.map((day) => [day, null])));
      await use(api);
    },
    { auto: true },
  ],

  // Opens pages in separate browser sessions, and fails the test if any of them has an error.
  open: async ({ browser }, use) => {
    const errors = [];
    const contexts = [];
    await use(async (path, options) => {
      const context = await browser.newContext(options);
      contexts.push(context);
      const page = await context.newPage();
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(path);
      return page;
    });
    for (const context of contexts) {
      await context.close();
    }
    expect(errors).toEqual([]);
  },
});
