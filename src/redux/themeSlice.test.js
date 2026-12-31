
import { describe, it, expect } from "vitest";

import themeReducer, { toggleTheme } from "./themeSlice";

describe("Theme Slice Tests", () => {
  // Test 6
  it("should return the initial theme state", () => {
    expect(themeReducer(undefined, { type: "unknown" })).toEqual({
      isDarkMode: false,
    });
  });

  // Test 7
  it("should toggle dark mode", () => {
    const state = themeReducer(
      { isDarkMode: false },
      toggleTheme()
    );

    expect(state.isDarkMode).toBe(true);
  });
});
