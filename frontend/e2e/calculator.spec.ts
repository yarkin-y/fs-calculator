import { expect, test, type Locator, type Page } from "@playwright/test";

const endpoint = "/api/v1/calculate";
const output = (page: Page) => page.getByRole("status", { name: "Result" });
const calculate = (page: Page) =>
  page.getByRole("button", { name: "Calculate" });

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Guided" }).click();
  await expect(calculate(page)).toBeVisible();
});

for (const [label, operation, operands, result] of [
  ["Addition", "add", [12, 8], 20],
  ["Subtraction", "subtract", [4, 10], -6],
  ["Multiplication", "multiply", [-6, 7], -42],
  ["Division", "divide", [5, 2], 2.5],
  ["Power", "power", [2, -3], 0.125],
  ["Square root", "sqrt", [144], 12],
  ["Percentage", "percentage", [25], 0.25],
] as const) {
  test(label + " uses the Go API", async ({ page }) => {
    await page.getByRole("radio", { name: label }).check();
    const fields = page.getByRole("textbox");
    await expect(fields).toHaveCount(operands.length);
    for (const [index, number] of operands.entries()) {
      await fields.nth(index).fill(String(number));
    }
    const received = page.waitForResponse(endpoint);
    await calculate(page).click();
    const response = await received;
    expect(response.request().method()).toBe("POST");
    expect(response.request().postDataJSON()).toEqual({ operation, operands });
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ operation, result });
    await expect(output(page)).toHaveText(String(result));
  });
}

test("keyboard focus, invalid input, division by zero and correction", async ({
  page,
}) => {
  const keyboard = page.keyboard;
  const first = page.getByRole("textbox", { name: "First number" });
  const second = page.getByRole("textbox", { name: "Second number" });
  let requests = 0;
  page.on("request", (request) => {
    if (request.url().endsWith(endpoint)) requests++;
  });
  await keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Reset" })).toBeFocused();
  await keyboard.press("Tab");
  await expect(page.getByRole("radio", { name: "Addition" })).toBeFocused();
  for (let i = 0; i < 3; i++) await keyboard.press("ArrowRight");
  const division = page.getByRole("radio", { name: "Division" });
  await expect(division).toBeChecked();
  await expect(division).toBeFocused();
  await expect(division.locator("+ span")).toHaveCSS("outline-style", "solid");
  await keyboard.press("Tab");
  await expect(first).toBeFocused();
  await keyboard.type("2e");
  await keyboard.press("Enter");
  await expect(first).toHaveAccessibleDescription(/Use a number/);
  await expect(second).toHaveAccessibleDescription("Enter a number.");
  await expect(first).toBeFocused();
  expect(requests).toBe(0);

  await keyboard.type("1");
  await keyboard.press("Tab");
  await expect(second).toBeFocused();
  await keyboard.type("0");
  const failed = page.waitForResponse(endpoint);
  await keyboard.press("Enter");
  const response = await failed;
  expect(response.status()).toBe(422);
  expect(await response.json()).toMatchObject({
    error: { code: "DIVISION_BY_ZERO" },
  });
  await expect(page.getByRole("alert")).toContainText("Cannot divide by zero");
  await keyboard.press("Backspace");
  await keyboard.type("4");
  await keyboard.press("Enter");
  await expect(output(page)).toHaveText("5");
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(requests).toBe(2);
});

test("offline failure preserves inputs and permits retry after reconnecting", async ({
  page,
  context,
}) => {
  await page.getByRole("radio", { name: "Square root" }).check();
  const number = page.getByRole("textbox");
  await number.fill("-9");
  await calculate(page).click();
  await expect(page.getByRole("alert")).toContainText("positive number");
  await number.fill("9");
  await context.setOffline(true);
  try {
    await calculate(page).click();
    await expect(page.getByRole("alert")).toContainText("Cannot reach");
    await expect(number).toHaveValue("9");
  } finally {
    await context.setOffline(false);
  }
  await calculate(page).click();
  await expect(output(page)).toHaveText("3");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [768, 1024],
  [1440, 900],
] as const) {
  test.describe(width + "px", () => {
    const touch = width <= 768;
    test.use({ viewport: { width, height }, isMobile: touch, hasTouch: touch });
    test("keypad supports grouped calculations without clipping controls", async ({
      page,
    }) => {
      await page.getByRole("button", { name: "Keypad" }).click();
      const pad = page.getByRole("group", { name: "Number pad" });
      await expect(pad).toBeInViewport({ ratio: 1 });
      const buttons = pad.getByRole("button");
      expect(
        await buttons.evaluateAll((keys) =>
          keys.every((key) => {
            const box = key.getBoundingClientRect();
            return box.width >= 44 && box.height >= 44;
          }),
        ),
      ).toBe(true);
      for (const name of [
        "2",
        "Multiply",
        "Open parenthesis",
        "3",
        "Add",
        "4",
        "Close parenthesis",
        "Power",
        "2",
        "Calculate",
      ]) {
        const button = pad.getByRole("button", { name, exact: true });
        if (touch) await button.tap();
        else await button.click();
      }
      await expect(output(page)).toHaveText("98");
      await expect(output(page)).toBeInViewport({ ratio: 1 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    });
    test("long results, unary input layout and reset", async ({ page }) => {
      const first = page.getByRole("textbox", { name: "First number" });
      const second = page.getByRole("textbox", { name: "Second number" });
      const activate = (control: Locator) =>
        touch ? control.tap() : control.click();
      if (touch) {
        const sizes = await page
          .getByRole("radio")
          .evaluateAll((radios) =>
            radios.map((radio) =>
              Math.min(radio.clientWidth, radio.clientHeight),
            ),
          );
        expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44);
        await activate(page.getByRole("checkbox", { name: /Full keyboard/ }));
        await expect(first).toHaveAttribute("inputmode", "text");
      }
      const value = "-1.7976931348623157e+308";
      await first.fill(value);
      await second.fill("0");
      await activate(calculate(page));
      const result = output(page);
      await expect(result).toHaveText(value);
      await expect(result).toBeInViewport({ ratio: 1 });
      await expect(calculate(page)).toBeInViewport({ ratio: 1 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      expect(
        await result.evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth &&
            el.scrollHeight <= el.clientHeight,
        ),
      ).toBe(true);
      await activate(page.getByRole("radio", { name: "Percentage" }));
      const field = page.getByRole("textbox", { name: "Number", exact: true });
      const hint = page.getByText("Divides the number by 100.");
      await expect(field).toHaveAccessibleDescription(
        "Divides the number by 100.",
      );
      const inputBox = await field.boundingBox();
      const hintBox = await hint.boundingBox();
      expect(inputBox!.width).toBeGreaterThan(200);
      expect(hintBox!.y).toBeGreaterThanOrEqual(inputBox!.y + inputBox!.height);
      await field.fill("50");
      await activate(calculate(page));
      await expect(result).toHaveText("0.5");
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      await activate(page.getByRole("button", { name: "Reset" }));
      await expect(first).toHaveValue("");
      await expect(second).toHaveValue("");
      await expect(page.getByRole("radio", { name: "Addition" })).toBeChecked();
    });
  });
}
