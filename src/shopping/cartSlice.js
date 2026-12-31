
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { auth, firebaseConfig } from "../firebase";
import { showNotification } from "../redux/uiSlice";

// Fetch Cart from Firebase
export const fetchCart = createAsyncThunk(
  "cart/fetchCart",
  async (_, { dispatch }) => {
    try {
      const user = auth.currentUser;

      if (!user) {
        throw new Error("Please login first.");
      }

      const userId = user.uid;
      const token = await user.getIdToken();

      dispatch(
        showNotification({
          status: "pending",
          title: "Sending Request",
          message: "Fetching your cart...",
        })
      );

      const databaseURL = firebaseConfig.databaseURL.replace(/\/$/, "");

      const response = await fetch(
        `${databaseURL}/cart/${userId}.json?auth=${encodeURIComponent(token)}`
      );

      if (!response.ok) {
        throw new Error(`Unable to fetch cart. Status: ${response.status}`);
      }

      const data = await response.json();

      const items = data
        ? Array.isArray(data)
          ? data.filter(Boolean)
          : Object.values(data)
        : [];

      dispatch(
        showNotification({
          status: "success",
          title: "Success",
          message: "Cart loaded successfully!",
        })
      );

      return items;
    } catch (error) {
      dispatch(
        showNotification({
          status: "error",
          title: "Error",
          message: error.message,
        })
      );

      throw error;
    }
  }
);

// Send Cart Data to Firebase using createAsyncThunk
export const sendCartData = createAsyncThunk(
  "cart/sendCartData",
  async (items, { dispatch }) => {
    try {
      const user = auth.currentUser;

      if (!user) {
        throw new Error("Please login first.");
      }

      const userId = user.uid;
      const token = await user.getIdToken();

      dispatch(
        showNotification({
          status: "pending",
          title: "Sending Request",
          message: "Saving your cart...",
        })
      );

      const databaseURL = firebaseConfig.databaseURL.replace(/\/$/, "");

      const response = await fetch(
        `${databaseURL}/cart/${userId}.json?auth=${encodeURIComponent(token)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(items),
        }
      );

      if (!response.ok) {
        throw new Error(`Unable to save cart. Status: ${response.status}`);
      }

      dispatch(
        showNotification({
          status: "success",
          title: "Success",
          message: "Cart saved successfully!",
        })
      );

      return items;
    } catch (error) {
      dispatch(
        showNotification({
          status: "error",
          title: "Error",
          message: error.message,
        })
      );

      throw error;
    }
  }
);

const initialState = {
  isCartVisible: false,
  items: [],
  fetchStatus: "idle",
  sendStatus: "idle",
};

const cartSlice = createSlice({
  name: "cart",
  initialState,

  reducers: {
    toggleCart: (state) => {
      state.isCartVisible = !state.isCartVisible;
    },

    addToCart: (state, action) => {
      const existingItem = state.items.find(
        (item) => item.id === action.payload.id
      );

      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        state.items.push({
          ...action.payload,
          quantity: 1,
        });
      }
    },

    increaseQuantity: (state, action) => {
      const item = state.items.find(
        (item) => item.id === action.payload
      );

      if (item) {
        item.quantity += 1;
      }
    },

    decreaseQuantity: (state, action) => {
      const item = state.items.find(
        (item) => item.id === action.payload
      );

      if (item) {
        item.quantity -= 1;
      }

      state.items = state.items.filter(
        (item) => item.quantity > 0
      );
    },

    removeFromCart: (state, action) => {
      state.items = state.items.filter(
        (item) => item.id !== action.payload
      );
    },
  },

  extraReducers: (builder) => {
    builder
      // Fetch Cart
      .addCase(fetchCart.pending, (state) => {
        state.fetchStatus = "loading";
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.fetchStatus = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchCart.rejected, (state) => {
        state.fetchStatus = "failed";
      })

      // Send Cart Data
      .addCase(sendCartData.pending, (state) => {
        state.sendStatus = "loading";
      })
      .addCase(sendCartData.fulfilled, (state) => {
        state.sendStatus = "succeeded";
      })
      .addCase(sendCartData.rejected, (state) => {
        state.sendStatus = "failed";
      });
  },
});

export const {
  toggleCart,
  addToCart,
  increaseQuantity,
  decreaseQuantity,
  removeFromCart,
} = cartSlice.actions;

export default cartSlice.reducer;
