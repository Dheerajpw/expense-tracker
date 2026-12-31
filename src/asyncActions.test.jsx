
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";

import App from "./App";
import authReducer from "./redux/authSlice";
import expensesReducer from "./redux/expensesSlice";
import themeReducer from "./redux/themeSlice";
import uiReducer from "./redux/uiSlice";
import cartReducer from "./shopping/cartSlice";

import { auth } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";

vi.mock("./firebase", () => ({
  auth: {
    currentUser: null,
  },
  firebaseConfig: {
    databaseURL: "https://test-database.example.com",
    apiKey: "test-api-key",
  },
}));

vi.mock("firebase/auth", () => ({
  onAuthStateChanged: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("./shopping/cartSlice", async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    fetchCart: () => async () => ({
      type: "cart/fetchCart/fulfilled",
      payload: [],
    }),
  };
});

const createTestStore = () =>
  configureStore({
    reducer: {
      auth: authReducer,
      expenses: expensesReducer,
      theme: themeReducer,
      ui: uiReducer,
      cart: cartReducer,
    },
  });

const renderApp = (user = null) => {
  const store = createTestStore();

  auth.currentUser = user;

  vi.mocked(onAuthStateChanged).mockImplementation(
    (_auth, callback) => {
      callback(user);
      return vi.fn();
    }
  );

  return render(
    <Provider store={store}>
      <App />
    </Provider>
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  auth.currentUser = null;
  vi.stubGlobal("alert", vi.fn());
});

// Shared authenticated user helper
const createAuthenticatedUser = () => ({
  uid: "test-user-123",
  getIdToken: vi.fn().mockResolvedValue("test-firebase-token"),
});

// Shared authenticated app helper
const setupAuthenticatedApp = (apiResponse) => {
  const mockFetch = vi.fn().mockImplementation((url) => {
    if (String(url).includes("accounts:lookup")) {
      return Promise.resolve({
        ok: true,
        json: async () => ({ users: [] }),
      });
    }

    if (String(url).includes("/expenses/")) {
      return Promise.resolve({
        ok: true,
        json: async () => ({}),
      });
    }

    if (
      String(url).includes("accounts:sendOobCode") ||
      String(url).includes("accounts:update")
    ) {
      return Promise.resolve(apiResponse);
    }

    return Promise.reject(new Error("Unexpected API call"));
  });

  vi.stubGlobal("fetch", mockFetch);

  renderApp(createAuthenticatedUser());

  return mockFetch;
};

// Forgot Password Tests
describe("Async Forgot Password Actions", () => {
  it("should send a password reset email successfully", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        email: "test@example.com",
      }),
    });

    vi.stubGlobal("fetch", mockFetch);

    renderApp();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Forgot Password?",
      })
    );

    fireEvent.change(
      screen.getByPlaceholderText("Enter your email"),
      {
        target: { value: "test@example.com" },
      }
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Send Reset Email",
      })
    );

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("accounts:sendOobCode"),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          requestType: "PASSWORD_RESET",
          email: "test@example.com",
        }),
      })
    );

    expect(
      await screen.findByRole("heading", { name: "Login" })
    ).toBeInTheDocument();

    expect(window.alert).toHaveBeenCalledWith(
      "Password reset email sent successfully!"
    );
  });

  it("should display an error when password reset API fails", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        error: {
          message: "EMAIL_NOT_FOUND",
        },
      }),
    });

    vi.stubGlobal("fetch", mockFetch);

    renderApp();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Forgot Password?",
      })
    );

    fireEvent.change(
      screen.getByPlaceholderText("Enter your email"),
      {
        target: { value: "wrong@example.com" },
      }
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Send Reset Email",
      })
    );

    expect(
      await screen.findByText("EMAIL_NOT_FOUND")
    ).toBeInTheDocument();

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});

// Email Verification Tests
describe("Async Email Verification Actions", () => {
  it("should send an email verification successfully", async () => {
    const mockFetch = setupAuthenticatedApp({
      ok: true,
      json: async () => ({
        email: "test@example.com",
      }),
    });

    const verifyButton = await screen.findByRole("button", {
      name: "Verify Email",
    });

    fireEvent.click(verifyButton);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining("accounts:sendOobCode"),
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            requestType: "VERIFY_EMAIL",
            idToken: "test-firebase-token",
          }),
        })
      );
    });

    expect(window.alert).toHaveBeenCalledWith(
      "Verification email sent to your email address!"
    );
  });

  it("should display an error when email verification API fails", async () => {
    const mockFetch = setupAuthenticatedApp({
      ok: false,
      json: async () => ({
        error: {
          message: "INVALID_ID_TOKEN",
        },
      }),
    });

    const verifyButton = await screen.findByRole("button", {
      name: "Verify Email",
    });

    fireEvent.click(verifyButton);

    expect(
      await screen.findByText("INVALID_ID_TOKEN")
    ).toBeInTheDocument();

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("accounts:sendOobCode"),
      expect.objectContaining({
        method: "POST",
      })
    );
  });
});

// Profile Update Tests
describe("Async Profile Update Actions", () => {
  it("should update the user profile successfully", async () => {
    const mockFetch = setupAuthenticatedApp({
      ok: true,
      json: async () => ({
        idToken: "updated-firebase-token",
        displayName: "Test User",
      }),
    });

    const completeButton = await screen.findByRole("button", {
      name: "Complete Now",
    });

    fireEvent.click(completeButton);

    fireEvent.change(
      screen.getByPlaceholderText("Full Name"),
      {
        target: { value: "Test User" },
      }
    );

    fireEvent.change(
      screen.getByPlaceholderText("Profile Photo URL"),
      {
        target: { value: "https://example.com/photo.jpg" },
      }
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Update Profile",
      })
    );

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining("accounts:update"),
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            idToken: "test-firebase-token",
            displayName: "Test User",
            photoUrl: "https://example.com/photo.jpg",
            returnSecureToken: true,
          }),
        })
      );
    });

    expect(window.alert).toHaveBeenCalledWith(
      "Profile updated successfully!"
    );
  });

  it("should display an error when profile update API fails", async () => {
    const mockFetch = setupAuthenticatedApp({
      ok: false,
      json: async () => ({
        error: {
          message: "INVALID_ID_TOKEN",
        },
      }),
    });

    const completeButton = await screen.findByRole("button", {
      name: "Complete Now",
    });

    fireEvent.click(completeButton);

    fireEvent.change(
      screen.getByPlaceholderText("Full Name"),
      {
        target: { value: "Test User" },
      }
    );

    fireEvent.change(
      screen.getByPlaceholderText("Profile Photo URL"),
      {
        target: { value: "https://example.com/photo.jpg" },
      }
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Update Profile",
      })
    );

    expect(
      await screen.findByText("INVALID_ID_TOKEN")
    ).toBeInTheDocument();

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("accounts:update"),
      expect.objectContaining({
        method: "POST",
      })
    );
  });
});

// Add Expense API Tests
describe("Async Add Expense Actions", () => {
  it("should display an error when adding an expense API fails", async () => {
    const mockFetch = vi.fn().mockImplementation((url, options = {}) => {
      if (String(url).includes("accounts:lookup")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ users: [] }),
        });
      }

      if (String(url).includes("/expenses/")) {
        if (options.method === "POST") {
          return Promise.resolve({
            ok: false,
            json: async () => ({}),
          });
        }

        return Promise.resolve({
          ok: true,
          json: async () => ({}),
        });
      }

      return Promise.reject(new Error("Unexpected API call"));
    });

    vi.stubGlobal("fetch", mockFetch);

    renderApp(createAuthenticatedUser());

    await screen.findByPlaceholderText("Amount (₹)");

    fireEvent.change(
      screen.getByPlaceholderText("Amount (₹)"),
      {
        target: { value: "500" },
      }
    );

    fireEvent.change(
      screen.getByPlaceholderText("Expense description"),
      {
        target: { value: "Test expense" },
      }
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "+ Add Expense",
      })
    );

   expect(
  await screen.findAllByText("Unable to add expense.")
).toHaveLength(2);

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/expenses/"),
      expect.objectContaining({
        method: "POST",
      })
    );
  });
    it("should add an expense successfully", async () => {
    const mockFetch = vi.fn().mockImplementation((url, options = {}) => {
      if (String(url).includes("accounts:lookup")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ users: [] }),
        });
      }

      if (String(url).includes("/expenses/")) {
        if (options.method === "POST") {
          return Promise.resolve({
            ok: true,
            json: async () => ({ name: "expense-123" }),
          });
        }

        return Promise.resolve({
          ok: true,
          json: async () => ({}),
        });
      }

      return Promise.reject(new Error("Unexpected API call"));
    });

    vi.stubGlobal("fetch", mockFetch);

    renderApp(createAuthenticatedUser());

    await screen.findByPlaceholderText(/Amount/);

    fireEvent.change(screen.getByPlaceholderText(/Amount/), {
      target: { value: "500" },
    });

    fireEvent.change(
      screen.getByPlaceholderText("Expense description"),
      {
        target: { value: "Test expense" },
      }
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "+ Add Expense",
      })
    );

    expect(
      await screen.findByText("Expense added successfully!")
    ).toBeInTheDocument();

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/expenses/"),
      expect.objectContaining({
        method: "POST",
      })
    );
  });
    it("should display an error when updating an expense API fails", async () => {
    const mockFetch = vi.fn().mockImplementation((url, options = {}) => {
      if (String(url).includes("accounts:lookup")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ users: [] }),
        });
      }

      if (String(url).includes("/expenses/")) {
        if (options.method === "PUT") {
          return Promise.resolve({
            ok: false,
            json: async () => ({}),
          });
        }

        return Promise.resolve({
          ok: true,
          json: async () => ({
            "expense-123": {
              amount: 100,
              description: "Old expense",
              category: "Food",
              date: "2026-12-31",
            },
          }),
        });
      }

      return Promise.reject(new Error("Unexpected API call"));
    });

    vi.stubGlobal("fetch", mockFetch);

    renderApp(createAuthenticatedUser());

    await screen.findByText("Old expense");

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));

    fireEvent.change(
      screen.getByPlaceholderText("Expense description"),
      {
        target: { value: "Updated expense" },
      }
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Update Expense" })
    );

    expect(
      await screen.findAllByText("Unable to update expense.")
    ).toHaveLength(2);

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/expenses/"),
      expect.objectContaining({
        method: "PUT",
      })
    );
  });
    it("should display an error when deleting an expense API fails", async () => {
    const mockFetch = vi.fn().mockImplementation((url, options = {}) => {
      if (String(url).includes("accounts:lookup")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ users: [] }),
        });
      }

      if (String(url).includes("/expenses/")) {
        if (options.method === "DELETE") {
          return Promise.resolve({
            ok: false,
            json: async () => ({}),
          });
        }

        return Promise.resolve({
          ok: true,
          json: async () => ({
            "expense-123": {
              amount: 100,
              description: "Old expense",
              category: "Food",
              date: "2026-12-31",
            },
          }),
        });
      }

      return Promise.reject(new Error("Unexpected API call"));
    });

    vi.stubGlobal("fetch", mockFetch);

    renderApp(createAuthenticatedUser());

    await screen.findByText("Old expense");

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(
      await screen.findAllByText("Unable to delete expense.")
    ).toHaveLength(2);

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/expenses/"),
      expect.objectContaining({
        method: "DELETE",
      })
    );
  });
});
