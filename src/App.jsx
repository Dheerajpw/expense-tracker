
import { useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail
} from "firebase/auth";
import { auth } from "./firebase";
import "./App.css";

function App() {
  const [page, setPage] = useState("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const resetFields = () => {
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setError("");
  };

  // Signup
  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    try {
      setLoading(true);

      await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      console.log("User has successfully signed up");

      resetFields();
      setPage("login");
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Login
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setLoading(true);

      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      const token = await userCredential.user.getIdToken();

      localStorage.setItem("token", token);

      resetFields();
      setPage("welcome");
    } catch (error) {
      alert("Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  // Forgot Password
  const handleForgotPassword = async () => {
    if (!email) {
      alert("Please enter your email first");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email);
      alert("Password reset email sent successfully");
    } catch (error) {
      alert(error.message);
    }
  };

  // Welcome Screen
  if (page === "welcome") {
    return (
      <div className="container">
        <h1>Welcome to Expense Tracker</h1>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="signup-box">
        <h2>{page === "login" ? "Login" : "SignUp"}</h2>

        <form onSubmit={page === "login" ? handleLogin : handleSignup}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {page === "signup" && (
            <input
              type="password"
              placeholder="Confirm Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          )}

          {error && <p className="error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : page === "login"
              ? "Login"
              : "Sign up"}
          </button>
        </form>

        {page === "login" && (
          <p className="forgot-password" onClick={handleForgotPassword}>
            Forgot Password?
          </p>
        )}
      </div>

      <div className="login-box">
        {page === "login" ? (
          <>
            Don't have account?{" "}
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                resetFields();
                setPage("signup");
              }}
            >
              Signup
            </a>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                resetFields();
                setPage("login");
              }}
            >
              Login
            </a>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
