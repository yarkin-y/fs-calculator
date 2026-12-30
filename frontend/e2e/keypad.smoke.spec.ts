import { expect, test } from "@playwright/test";

test("keypad groups expressions and chains the server result", async ({
  page,
}) => {
  await page.goto("/");
  const key = (name: string) => page.getByRole("button", { name, exact: true });
  const result = page.getByRole("status", { name: "Result" });
  for (const name of [
    "Open parenthesis",
    "2",
    "Add",
    "3",
    "Close parenthesis",
    "Multiply",
    "4",
    "Subtract",
    "1",
  ]) {
    await key(name).click();
  }
  const received = page.waitForResponse("/api/v1/evaluate");
  await key("Calculate").click();
  const response = await received;
  expect(response.request().postDataJSON()).toEqual({
    expression: "(2+3)×4−1",
  });
  expect(await response.json()).toEqual({ result: 19 });
  await expect(result).toHaveText("19");
  await key("Add").click();
  await key("1").click();
  await key("Calculate").click();
  await expect(result).toHaveText("20");
  const input = page.getByRole("textbox", { name: "Expression" });
  await input.focus();
  await input.press("End");
  await input.press("*");
  await input.press("3");
  await input.press("Enter");
  await expect(result).toHaveText("60");
});

test("typed precedence, syntax recovery and switching modes", async ({
  page,
}) => {
  await page.goto("/");
  const expression = page.getByRole("textbox", { name: "Expression" });
  await expression.fill("4*(3+");
  await expression.press("Enter");
  await expect(page.getByRole("alert")).toContainText("parentheses");
  await expression.fill("2 + 3 * 4^2 - sqrt(16)");
  await expression.press("Enter");
  await expect(page.getByRole("status", { name: "Result" })).toHaveText("46");
  await page.getByRole("button", { name: "Guided" }).click();
  await page.getByRole("radio", { name: "Percentage" }).check();
  await page.getByRole("textbox").fill("25");
  await page.getByRole("button", { name: "Calculate" }).click();
  await expect(page.getByRole("status", { name: "Result" })).toHaveText("0.25");
});
