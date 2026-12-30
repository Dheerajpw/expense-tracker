import { useSelector, useDispatch } from "react-redux";

import {
  increment,
  decrement,
  incrementBy2,
  decrementBy2,
  incrementBy5,
  decrementBy5,
} from "./redux/actions";

function App() {
  const count = useSelector((state) => state.counter);
  const dispatch = useDispatch();

  return (
    <div style={{ textAlign: "center", marginTop: "100px" }}>
      <h1>Redux Counter App</h1>

      <h2>Counter: {count}</h2>

      <button onClick={() => dispatch(increment())}>
        Increment
      </button>

      <button onClick={() => dispatch(decrement())}>
        Decrement
      </button>

      <button onClick={() => dispatch(incrementBy2())}>
        Increment By 2
      </button>

      <button onClick={() => dispatch(decrementBy2())}>
        Decrement By 2
      </button>

      <button onClick={() => dispatch(incrementBy5())}>
        IncrementBy5
      </button>

      <button onClick={() => dispatch(decrementBy5())}>
        DecrementBy5
      </button>
    </div>
  );
}

export default App;