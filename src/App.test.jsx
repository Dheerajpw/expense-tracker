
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

import { onAuthStateChanged } from "firebase/auth";

vi.mock("./firebase", () => ({
  auth: {
    currentUser: {
      uid: "test-user",
      getIdToken: vi.fn().mockResolvedValue("test-token"),
    },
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

const createTestStore = (expenses = []) =>
  configureStore({
    reducer: {
      auth: authReducer,
      expenses: expensesReducer,
      theme: themeReducer,
      ui: uiReducer,
      cart: cartReducer,
    },
    preloadedState: {
      auth: {
        isAuthenticated: false,
        token: null,
        userId: null,
      },
      expenses: { expenses },
      theme: { isDarkMode: false },
      ui: { notification: null },
    },
  });

const renderApp = (expenses = []) => {
  const store = createTestStore(expenses);

  const firebaseExpenses = Object.fromEntries(
    expenses.map(({ id, ...expense }) => [id, expense])
  );

  vi.mocked(onAuthStateChanged).mockImplementation(
    (_auth, callback) => {
      callback({
        uid: "test-user",
        getIdToken: vi.fn().mockResolvedValue("test-token"),
      });

      return vi.fn();
    }
  );

  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation(async (url, options = {}) => {
      if (String(url).includes("accounts:lookup")) {
        return {
          ok: true,
          json: async () => ({ users: [] }),
        };
      }

      if (options.method === "POST") {
        return {
          ok: true,
          json: async () => ({ name: "new-expense-id" }),
        };
      }

      if (options.method === "PUT" || options.method === "DELETE") {
        return {
          ok: true,
          json: async () => ({}),
        };
      }

      if (String(url).includes("/expenses/")) {
        return {
          ok: true,
          json: async () => firebaseExpenses,
        };
      }

      return {
        ok: true,
        json: async () => null,
      };
    })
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
});

describe("Expense Tracker User Actions", () => {
  it("should display the expense management form", async () => {
    renderApp();

    expect(
      await screen.findByText("Manage Expenses")
    ).toBeInTheDocument();
  });

  it("should accept an amount in the amount input", async () => {
    renderApp();

    const amountInput = await screen.findByPlaceholderText(/Amount/);

    fireEvent.change(amountInput, {
      target: { value: "500" },
    });

    expect(amountInput).toHaveValue(500);
  });

  it("should accept an expense description", async () => {
    renderApp();

    const descriptionInput =
      await screen.findByPlaceholderText("Expense description");

    fireEvent.change(descriptionInput, {
      target: { value: "Lunch" },
    });

    expect(descriptionInput).toHaveValue("Lunch");
  });

  it("should allow selecting an expense category", async () => {
    renderApp();

    const categorySelect = await screen.findByDisplayValue("Food");

    fireEvent.change(categorySelect, {
      target: { value: "Shopping" },
    });

    expect(categorySelect).toHaveValue("Shopping");
  });

  it("should add a new expense", async () => {
    renderApp();

    fireEvent.change(
      await screen.findByPlaceholderText(/Amount/),
      { target: { value: "500" } }
    );

    fireEvent.change(
      screen.getByPlaceholderText("Expense description"),
      { target: { value: "Lunch" } }
    );

    fireEvent.click(
      screen.getByRole("button", { name: "+ Add Expense" })
    );

    expect(
      await screen.findByText("Lunch")
    ).toBeInTheDocument();
  });

  it("should display the saved expense in the list", async () => {
    renderApp();

    fireEvent.change(
      await screen.findByPlaceholderText(/Amount/),
      { target: { value: "750" } }
    );

    fireEvent.change(
      screen.getByPlaceholderText("Expense description"),
      { target: { value: "Groceries" } }
    );

    fireEvent.click(
      screen.getByRole("button", { name: "+ Add Expense" })
    );

    expect(
      await screen.findByText("Groceries")
    ).toBeInTheDocument();
  });

  it("should load expense details when Edit is clicked", async () => {
    renderApp([
      {
        id: "expense-1",
        amount: 500,
        description: "Lunch",
        category: "Food",
      },
    ]);

    fireEvent.click(
      await screen.findByRole("button", { name: "Edit" })
    );

    expect(
      screen.getByPlaceholderText(/Amount/)
    ).toHaveValue(500);

    expect(
      screen.getByPlaceholderText("Expense description")
    ).toHaveValue("Lunch");
  });

  it("should update an existing expense", async () => {
    renderApp([
      {
        id: "expense-1",
        amount: 500,
        description: "Lunch",
        category: "Food",
      },
    ]);

    fireEvent.click(
      await screen.findByRole("button", { name: "Edit" })
    );

    fireEvent.change(screen.getByPlaceholderText(/Amount/), {
      target: { value: "900" },
    });

    fireEvent.change(
      screen.getByPlaceholderText("Expense description"),
      { target: { value: "Dinner" } }
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Update Expense" })
    );

    expect(
      await screen.findByText("Dinner")
    ).toBeInTheDocument();
  });

  it("should cancel expense editing", async () => {
    renderApp([
      {
        id: "expense-1",
        amount: 500,
        description: "Lunch",
        category: "Food",
      },
    ]);

    fireEvent.click(
      await screen.findByRole("button", { name: "Edit" })
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Cancel" })
    );

    expect(
      screen.getByRole("button", { name: "+ Add Expense" })
    ).toBeInTheDocument();
  });

  it("should delete an expense", async () => {
    renderApp([
      {
        id: "expense-1",
        amount: 500,
        description: "Lunch",
        category: "Food",
      },
    ]);

    fireEvent.click(
      await screen.findByRole("button", { name: "Delete" })
    );

    await waitFor(() => {
      expect(
        screen.queryByText("Lunch")
      ).not.toBeInTheDocument();
    });
  });
});
