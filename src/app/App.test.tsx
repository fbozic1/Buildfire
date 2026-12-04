import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { App } from "./App";

it("renders the Buildfire heading", () => {
  render(<App />);
  expect(screen.getByRole("heading", { name: "Buildfire" })).toBeInTheDocument();
});
