import {
  INCREMENT,
  DECREMENT,
  INCREMENTBY2,
  DECREMENTBY2,
  INCREMENTBY5,
  DECREMENTBY5,
} from "./actions";

const initialState = {
  counter: 0,
};

const counterReducer = (state = initialState, action) => {
  switch (action.type) {
    case INCREMENT:
      return { ...state, counter: state.counter + 1 };

    case DECREMENT:
      return { ...state, counter: state.counter - 1 };

    case INCREMENTBY2:
      return { ...state, counter: state.counter + 2 };

    case DECREMENTBY2:
      return { ...state, counter: state.counter - 2 };

    case INCREMENTBY5:
      return { ...state, counter: state.counter + 5 };

    case DECREMENTBY5:
      return { ...state, counter: state.counter - 5 };

    default:
      return state;
  }
};

export default counterReducer;