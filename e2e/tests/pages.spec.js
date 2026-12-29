import { test, expect } from "./fixtures.js";

for (const [path, text] of [
  ["/", "Meal planner"],
  ["/plan", "Monday"],
  ["/recipes", "All recipes"],
  ["/recipes/new", "Add a recipe"],
  ["/missing", "That page does not exist"],
]) {
  test(`${path} opens without asking other sites for anything`, async ({ open }) => {
    const page = await open("about:blank");
    const outside = [];
    page.on("request", (request) => {
      if (!/^(http:\/\/127\.0\.0\.1:8080\/|data:)/.test(request.url())) {
        outside.push(request.url());
      }
    });
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.getByText(text).first()).toBeVisible();
    expect(outside).toEqual([]);
  });
}

test("logging out uses the Cloudflare Access page", async ({ open }) => {
  const page = await open("/");
  await expect(page.getByRole("link", { name: "Log out" })).toHaveAttribute("href", "/cdn-cgi/access/logout");
});
