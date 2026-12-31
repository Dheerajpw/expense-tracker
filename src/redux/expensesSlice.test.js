
import { describe, it, expect } from "vitest";

import expensesReducer, {
  setExpenses,
  addExpense,
  deleteExpense,
  updateExpense,
  clearExpenses,
} from "./expensesSlice";

describe("Expenses Slice Tests", () => {
  const initialState = {
    expenses: [],
  };

  const sampleExpense = {
    id: 1,
    amount: 500,
    description: "Food",
    category: "Food",
  };

  // Test 1
  it("should return the initial state", () => {
    expect(expensesReducer(undefined, { type: "unknown" }))
      .toEqual(initialState);
  });

  // Test 2
  it("should set the expenses", () => {
    const state = expensesReducer(
      initialState,
      setExpenses([sampleExpense])
    );

    expect(state.expenses).toEqual([sampleExpense]);
  });

  // Test 3
  it("should add a new expense", () => {
    const state = expensesReducer(
      initialState,
      addExpense(sampleExpense)
    );

    expect(state.expenses).toHaveLength(1);
    expect(state.expenses[0].description).toBe("Food");
  });

  // Test 4
  it("should delete an expense by ID", () => {
    const state = expensesReducer(
      { expenses: [sampleExpense] },
      deleteExpense(1)
    );

    expect(state.expenses).toHaveLength(0);
  });

  // Test 5
  it("should update an existing expense", () => {
    const updatedExpense = {
      ...sampleExpense,
      amount: 1000,
    };

    const state = expensesReducer(
      { expenses: [sampleExpense] },
      updateExpense(updatedExpense)
    );

    expect(state.expenses[0].amount).toBe(1000);
  });
});
