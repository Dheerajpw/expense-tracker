
import { describe, it, expect } from "vitest";

import uiReducer, {
  showNotification,
  clearNotification,
} from "./uiSlice";

describe("UI Slice Tests", () => {
  // Test 8
  it("should show a notification", () => {
    const notification = {
      status: "success",
      title: "Success",
      message: "Expense added successfully",
    };

    const state = uiReducer(
      { notification: null },
      showNotification(notification)
    );

    expect(state.notification).toEqual(notification);
  });

  // Test 9
  it("should clear the notification", () => {
    const state = uiReducer(
      {
        notification: {
          status: "success",
          message: "Expense added successfully",
        },
      },
      clearNotification()
    );

    expect(state.notification).toBeNull();
  });
});
