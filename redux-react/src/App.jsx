import { useState } from "react";
import { useSelector, useDispatch } from "react-redux";

import {
  increment,
  decrement,
  incrementBy2,
  decrementBy2,
  incrementBy5,
  decrementBy5,
} from "./redux/actions";

import { login, logout } from "./redux/authSlice";

function App() {
  const count = useSelector((state) => state.counter.counter);

  const isAuthenticated = useSelector(
    (state) => state.auth.isAuthenticated
  );

  const dispatch = useDispatch();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = (e) => {
    e.preventDefault();
    dispatch(login());
  };

  if (!isAuthenticated) {
    return (
      <div style={{ textAlign: "center", marginTop: "100px" }}>
        <h1>Login</h1>

        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Enter Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ padding: "10px", margin: "10px" }}
          />

          <br />

          <input
            type="password"
            placeholder="Enter Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ padding: "10px", margin: "10px" }}
          />

          <br />

          <button type="submit">Login</button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ textAlign: "center", marginTop: "100px" }}>
      <h1>Welcome! You are Logged In.</h1>

      <button onClick={() => dispatch(logout())}>
        Logout
      </button>

      <hr />

      <h2>Redux Counter App</h2>
      <h2>Counter: {count}</h2>

      <button onClick={() => dispatch(increment())}>Increment</button>

      <button onClick={() => dispatch(decrement())}>Decrement</button>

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