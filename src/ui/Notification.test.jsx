
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import Notification from "./Notification";

describe("Notification Component Tests", () => {
  // Test 10
  it("should display the notification title and message", () => {
    render(
      <Notification
        notification={{
          status: "success",
          title: "Success",
          message: "Expense added successfully",
        }}
      />
    );

    expect(screen.getByText("Success")).toBeInTheDocument();
    expect(
      screen.getByText("Expense added successfully")
    ).toBeInTheDocument();
  });
});
