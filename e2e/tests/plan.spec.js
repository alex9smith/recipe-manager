import { test, expect, book, drink, website } from "./fixtures.js";

const now = new Date();
const isoDay = (day) =>
  [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(day).padStart(2, "0")].join("-");
const cell = (page, day) => page.locator(`.day[id="${day}"]`);

async function addNote(page, day, text) {
  await cell(page, day).click();
  await page.getByRole("dialog").getByLabel("Notes").pressSequentially(text);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
}

test("planning, notes and clearing a day show in another browser", async ({ api, open }) => {
  await api.addRecipe(book);
  const one = await open("/plan");
  const two = await open("/plan");

  await one.getByText(book.name).dragTo(cell(one, 11));
  await expect(cell(two, 11)).toContainText(book.name);
  await addNote(one, 11, "With bread");
  await expect.poll(async () => (await api.plan())[isoDay(11)]).toEqual({ recipe: book, notes: "With bread" });
  await one.reload();
  await expect(cell(one, 11)).toContainText(book.name);

  await cell(two, 11).click();
  await two.getByRole("button", { name: "Clear recipe" }).click();
  await expect(cell(one, 11)).not.toContainText(book.name);
  expect(await api.plan()).toEqual({});
});

test("changes made at the same time are both kept", async ({ api, open }) => {
  const one = await open("/plan");
  const two = await open("/plan");
  await Promise.all([addNote(one, 12, "From one"), addNote(two, 13, "From two")]);
  for (const page of [one, two]) {
    await expect(cell(page, 12)).toContainText("From one");
    await expect(cell(page, 13)).toContainText("From two");
  }
  await expect.poll(async () => Object.keys(await api.plan())).toEqual([isoDay(12), isoDay(13)]);
});

test("the home page shows changes to today", async ({ api, open }) => {
  const page = await open("/");
  await expect(page.getByText("Nothing planned for today")).toBeVisible();
  await api.changePlan({ [isoDay(now.getDate())]: { notes: "Leftovers" } });
  await expect(page.getByText("Leftovers")).toBeVisible();
});

test("a failed save is shown, then retried", async ({ api, open }) => {
  const page = await open("/plan");
  const warning = page.getByText("isn't saved yet");
  await page.route("**/api/v1/plan", (route) =>
    route.request().method() === "PATCH" ? route.abort() : route.continue()
  );
  await addNote(page, 14, "Offline");
  await expect(warning).toBeVisible();
  await page.unroute("**/api/v1/plan");
  await expect(warning).toBeHidden();
  expect((await api.plan())[isoDay(14)].notes).toBe("Offline");
});

test("a page that loses its connection catches up", async ({ api, open }) => {
  const page = await open("about:blank");
  const sockets = [];
  await page.routeWebSocket("**/api/v1/plan/live", (socket) => {
    socket.connectToServer();
    sockets.push(socket);
  });
  await page.goto("/plan");
  await expect.poll(() => sockets.length).toBeGreaterThan(0);
  await Promise.all(sockets.map((socket) => socket.close()));
  await api.changePlan({ [isoDay(15)]: { notes: "Missed" } });
  await expect(cell(page, 15)).toContainText("Missed");
});

test("opening the plan doesn't save anything", async ({ open }) => {
  const page = await open("about:blank");
  const saves = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") {
      saves.push(request.url());
    }
  });
  await page.goto("/plan");
  await expect(cell(page, 1)).toBeVisible();
  await page.waitForTimeout(3000);
  expect(saves).toEqual([]);
});

test("plan a recipe on a phone", async ({ api, open }) => {
  for (const recipe of [book, website, drink]) {
    await api.addRecipe(recipe);
  }
  const page = await open("/plan", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const popup = page.getByRole("dialog");
  const search = popup.getByLabel("Choose a recipe");
  await cell(page, 16).tap();
  await popup.getByLabel("Notes").fill("With bread");

  await search.fill("nothing like this");
  await expect(popup.getByText("No recipes found")).toBeVisible();
  await search.fill("STEW");
  await expect(popup.getByRole("button", { name: book.name })).toBeHidden();
  await popup.getByRole("button", { name: website.name }).tap();
  await expect(popup.getByRole("link", { name: "Recipe link" })).toBeVisible();
  await expect(search).toHaveValue("");

  await popup.getByRole("button", { name: "Close" }).last().tap();
  await expect(cell(page, 16)).toContainText(website.name);
  await expect.poll(async () => await api.plan()).toEqual({
    [isoDay(16)]: { recipe: website, notes: "With bread" },
  });
});
