import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { NumberField } from "./NumberField";

// These tests type key by key with userEvent, the one exception to the fireEvent.change rule: typing is what they test.

/** A field over a value of state, as the planner uses it: each commit becomes the field's value. */
function Field({ initial, onCommit }: { initial: number | null; onCommit: (value: number) => void }) {
  const [value, setValue] = useState(initial);
  return (
    <NumberField
      label="Faith" value={value} min={0} max={100} placeholder="none"
      onCommit={(v) => { onCommit(v); setValue(v); }}
    />
  );
}

function renderField(initial: number | null) {
  const onCommit = vi.fn<(value: number) => void>();
  render(<Field initial={initial} onCommit={onCommit} />);
  return { field: screen.getByRole("spinbutton", { name: "Faith" }), onCommit };
}

describe("NumberField", () => {
  it("deletes 40 with Backspace twice and takes 25 typed after it", async () => {
    const user = userEvent.setup();
    const { field, onCommit } = renderField(40);
    await user.type(field, "{Backspace}{Backspace}");
    expect(field).toHaveValue(null);
    await user.keyboard("25");
    expect(onCommit).toHaveBeenLastCalledWith(25);
    expect(field).toHaveValue(25);
  });

  it("takes 60 typed into the cleared field", async () => {
    const user = userEvent.setup();
    const { field, onCommit } = renderField(40);
    await user.clear(field);
    await user.type(field, "60");
    expect(onCommit).toHaveBeenLastCalledWith(60);
    expect(field).toHaveValue(60);
  });

  it("keeps 250 in the field while typing and commits the maximum on blur", async () => {
    const user = userEvent.setup();
    const { field, onCommit } = renderField(40);
    await user.clear(field);
    await user.type(field, "250");
    expect(field).toHaveValue(250);
    expect(onCommit).toHaveBeenLastCalledWith(25);
    await user.tab();
    expect(onCommit).toHaveBeenLastCalledWith(100);
    expect(field).toHaveValue(100);
  });

  it("leaves the state alone when the field is emptied, and shows it again on blur", async () => {
    const user = userEvent.setup();
    const { field, onCommit } = renderField(40);
    await user.clear(field);
    expect(field).toHaveValue(null);
    await user.tab();
    expect(onCommit).not.toHaveBeenCalled();
    expect(field).toHaveValue(40);
  });

  it("shows null as an empty field with its placeholder", () => {
    const { field } = renderField(null);
    expect(field).toHaveValue(null);
    expect(field).toHaveAttribute("placeholder", "none");
  });
});
