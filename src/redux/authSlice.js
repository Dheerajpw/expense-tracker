import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  isAuthenticated: false,
  token: null,
  userId: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    login: (state, action) => {
      state.isAuthenticated = true;
      state.token = action.payload.token;
      state.userId = action.payload.userId;
    },

    logout: (state) => {
      state.isAuthenticated = false;
      state.token = null;
      state.userId = null;
    },

    updateToken: (state, action) => {
      state.token = action.payload;
    },
  },
});

export const { login, logout, updateToken } = authSlice.actions;

export default authSlice.reducer;