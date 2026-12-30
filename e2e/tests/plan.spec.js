import { test, expect, book, drink, website } from "./fixtures.js";

// The plan opens on this week and next week, so today and the 7 days after it always show.
const isoDay = (daysFromToday, now = new Date()) => {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysFromToday);
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
};
const cell = (page, daysFromToday) => page.locator(`[data-date="${isoDay(daysFromToday)}"]`);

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

  await one.getByText(book.name).dragTo(cell(one, 1));
  await expect(cell(two, 1)).toContainText(book.name);
  await addNote(one, 1, "With bread");
  await expect.poll(async () => (await api.plan())[isoDay(1)]).toEqual({ recipe: book, notes: "With bread" });
  await one.reload();
  await expect(cell(one, 1)).toContainText(book.name);

  await cell(two, 1).click();
  await two.getByRole("button", { name: "Clear day" }).click();
  await expect(cell(one, 1)).not.toContainText(book.name);
  expect(await api.plan()).toEqual({});
});

test("changes made at the same time are both kept", async ({ api, open }) => {
  const one = await open("/plan");
  const two = await open("/plan");
  await Promise.all([addNote(one, 2, "From one"), addNote(two, 3, "From two")]);
  for (const page of [one, two]) {
    await expect(cell(page, 2)).toContainText("From one");
    await expect(cell(page, 3)).toContainText("From two");
  }
  await expect.poll(async () => Object.keys(await api.plan())).toEqual([isoDay(2), isoDay(3)]);
});

test("the home page shows changes to today", async ({ api, open }) => {
  const page = await open("/");
  await expect(page.getByText("Nothing planned for today")).toBeVisible();
  await api.changePlan({ [isoDay(0)]: { notes: "Leftovers" } });
  await expect(page.getByText("Leftovers")).toBeVisible();
});

test("a failed save is shown, then retried", async ({ api, open }) => {
  const page = await open("/plan");
  const warning = page.getByText("isn't saved yet");
  await page.route("**/api/v1/plan", (route) =>
    route.request().method() === "PATCH" ? route.abort() : route.continue()
  );
  await addNote(page, 4, "Offline");
  await expect(warning).toBeVisible();
  await page.unroute("**/api/v1/plan");
  await expect(warning).toBeHidden();
  expect((await api.plan())[isoDay(4)].notes).toBe("Offline");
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
  await api.changePlan({ [isoDay(5)]: { notes: "Missed" } });
  await expect(cell(page, 5)).toContainText("Missed");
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
  await expect(cell(page, 0)).toBeVisible();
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
  await cell(page, 6).tap();
  await popup.getByLabel("Notes").fill("With bread");

  await search.fill("nothing like this");
  await expect(popup.getByText("No recipes found")).toBeVisible();
  await search.fill("STEW");
  await expect(popup.getByRole("button", { name: book.name })).toBeHidden();
  await popup.getByRole("button", { name: website.name }).tap();
  await expect(popup.getByRole("link", { name: "Recipe link" })).toBeVisible();
  await expect(search).toHaveValue("");

  await popup.getByRole("button", { name: "Done" }).tap();
  await expect(cell(page, 6)).toContainText(website.name);
  await expect.poll(async () => await api.plan()).toEqual({
    [isoDay(6)]: { recipe: website, notes: "With bread" },
  });
});

test("move by a week or a month", async ({ api, open }) => {
  const page = await open("about:blank");
  await page.clock.setFixedTime(new Date(2026, 11, 30, 12));
  await page.goto("/plan");
  const title = page.getByRole("heading", { level: 1 });
  const days = page.locator("[data-date]");
  await expect(title).toHaveText("28 December to 10 January");
  await expect(days).toHaveCount(14);
  await expect(page.locator(".day-today")).toHaveAttribute("data-date", "2026-12-30");

  await page.getByRole("button", { name: "Forward one week" }).click();
  await expect(title).toHaveText("4 to 17 January");
  await expect(page.getByText("Week of 11 January")).toBeVisible();
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await expect(title).toHaveText("28 December to 10 January");

  await page.getByRole("button", { name: "Month" }).click();
  await expect(title).toHaveText("December 2026");
  await expect(days).toHaveCount(35);
  await expect(days.first()).toHaveAttribute("data-date", "2026-11-30");
  await page.getByRole("button", { name: "Forward one month" }).click();
  await page.getByRole("button", { name: "Forward one month" }).click();
  await expect(title).toHaveText("February 2027");
  await expect(days).toHaveCount(28);
});

for (const [name, leave] of [
  ["following a link", (page) => page.getByRole("link", { name: book.name }).click()],
  ["reloading", (page) => page.reload()],
  ["closing the page", (page) => page.close({ runBeforeUnload: true })],
]) {
  test(`${name} straight after typing a note still saves it`, async ({ api, open }) => {
    await api.addRecipe(book);
    const page = await open("/plan");
    await addNote(page, 1, "Last second");
    await leave(page);
    await expect.poll(async () => (await api.plan())[isoDay(1)]?.notes).toBe("Last second");
  });
}

test("a note is saved once typing stops, and other changes straight away", async ({ api, open }) => {
  const page = await open("about:blank");
  const saves = [];
  page.on("request", (request) => {
    if (request.method() === "PATCH") {
      saves.push(request.postDataJSON());
    }
  });
  await page.clock.install();
  await page.goto("/plan");
  await expect(cell(page, 1)).toBeVisible();
  await page.clock.pauseAt(Date.now() + 10_000);
  await addNote(page, 1, "Soup");
  await page.clock.runFor(900);
  expect(saves).toEqual([]);
  await page.clock.runFor(200);
  await expect.poll(async () => (await api.plan())[isoDay(1)]?.notes).toBe("Soup");
  expect(saves).toHaveLength(1);

  await cell(page, 1).click();
  await page.getByRole("button", { name: "Clear day" }).click();
  await page.clock.runFor(10);
  await expect.poll(() => saves).toHaveLength(2);
  expect(saves[1]).toEqual({ [isoDay(1)]: null });
});

test("a change that couldn't be saved is retried after following a link", async ({ api, open }) => {
  const page = await open("/plan");
  await page.route("**/api/v1/plan", (route) => (route.request().method() === "PATCH" ? route.abort() : route.continue()));
  await addNote(page, 1, "Offline");
  await expect(page.getByText("isn't saved yet")).toBeVisible();
  await page.getByRole("link", { name: "Recipes", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Recipes" })).toBeVisible();
  await page.unroute("**/api/v1/plan");
  await expect.poll(async () => (await api.plan())[isoDay(1)]?.notes).toBe("Offline");
});

test("leaving asks first when a change couldn't be saved", async ({ api, open }) => {
  const page = await open("/plan");
  await page.route("**/api/v1/plan", (route) => (route.request().method() === "PATCH" ? route.abort() : route.continue()));
  await addNote(page, 1, "Offline");
  await expect(page.getByText("isn't saved yet")).toBeVisible();
  const asked = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const dialog = await asked;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.dismiss();
  await expect(page.getByText("isn't saved yet")).toBeVisible();
});
