
const { createStore } = require("redux");

// Initial state
const initialState = {
  counter: 0,
};

// Reducer function
const counterReducer = (state = initialState, action) => {
  switch (action.type) {
    case "increment":
      return {
        ...state,
        counter: state.counter + 1,
      };

    case "decrement":
      return {
        ...state,
        counter: state.counter - 1,
      };

    default:
      return state;
  }
};

// Create Redux store
const store = createStore(counterReducer);

// Subscribe to store changes
store.subscribe(() => {
  console.log("Counter Value:", store.getState().counter);
});

// Dispatch increment action 5 times
store.dispatch({ type: "increment" });
store.dispatch({ type: "increment" });
store.dispatch({ type: "increment" });
store.dispatch({ type: "increment" });
store.dispatch({ type: "increment" });

// Dispatch decrement action
store.dispatch({ type: "decrement" });
