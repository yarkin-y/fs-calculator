import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import { App } from "./App";

test("renders the application heading in the main landmark", () => {
  render(<App />);

  const main = within(screen.getByRole("main"));
  expect(
    main.getByRole("heading", { level: 1, name: "FS-Calculator" }),
  ).toBeVisible();
});
