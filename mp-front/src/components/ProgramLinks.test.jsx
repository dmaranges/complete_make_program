import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import ProgramLinks from "./ProgramLinks";

afterEach(cleanup);

test("allows an editor to add, classify and remove a program link", () => {
  const onChange = vi.fn();
  const { rerender } = render(<ProgramLinks links={[]} editable onChange={onChange} language="en" />);
  fireEvent.click(screen.getByRole("button", { name: "Add link" }));
  expect(onChange).toHaveBeenLastCalledWith([{ url: "", type: "auto" }]);

  const url = "https://example.com/image";
  rerender(<ProgramLinks links={[{ url, type: "auto" }]} editable onChange={onChange} language="en" />);
  fireEvent.change(screen.getByLabelText("Link type 1"), { target: { value: "image" } });
  expect(onChange).toHaveBeenLastCalledWith([{ url, type: "image" }]);
  fireEvent.click(screen.getByRole("button", { name: "Remove 1" }));
  expect(onChange).toHaveBeenLastCalledWith([]);
});

test("shows saved links in read-only mode", () => {
  const url = "https://example.com/video";
  render(<ProgramLinks links={[{ url, type: "auto" }]} language="en" />);
  expect(screen.getByRole("link", { name: url }).getAttribute("href")).toBe(url);
  expect(screen.queryByRole("button", { name: "Add link" })).toBeNull();
});
