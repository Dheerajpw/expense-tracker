import { configureStore } from "@reduxjs/toolkit";

import authReducer from "./authSlice";
import expensesReducer from "./expensesSlice";
import themeReducer from "./themeSlice";
import cartReducer from "../shopping/cartSlice";
import uiReducer from "./uiSlice";

const store = configureStore({
  reducer: {
    auth: authReducer,
    expenses: expensesReducer,
    theme: themeReducer,
    cart: cartReducer,
    ui: uiReducer,
  },
});

export default store;