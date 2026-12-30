
import { useState, useEffect} from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  onAuthStateChanged
} from "firebase/auth";
import { auth, firebaseConfig } from "./firebase";
import "./App.css";

function App() {
  const [page, setPage] = useState("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [fullName, setFullName] = useState("");
const [photoURL, setPhotoURL] = useState("");

const [profileComplete, setProfileComplete] = useState(false);

useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, async (user) => {
    if (user) {
      try {
        const token = await user.getIdToken();

        localStorage.setItem("token", token);

        const response = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseConfig.apiKey}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              idToken: token,
            }),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error.message);
        }

        const userData = data.users[0];

        setFullName(userData.displayName || "");
        setPhotoURL(userData.photoUrl || "");
        setProfileComplete(Boolean(userData.displayName));
        setPage("welcome");

      } catch (error) {
        console.error("Profile fetch error:", error);
      }
    } else {
      setPage("login");
    }
  });

  return () => unsubscribe();
}, []);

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
      const user = userCredential.user;

setFullName(user.displayName || "");
setPhotoURL(user.photoURL || "");
setProfileComplete(Boolean(user.displayName));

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
const handleUpdateProfile = async (e) => {
  e.preventDefault();
  setError("");

  try {
    const token = localStorage.getItem("token");

    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:update?key=${firebaseConfig.apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          idToken: token,
          displayName: fullName,
          photoUrl: photoURL,
          returnSecureToken: true,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error.message);
    }

    localStorage.setItem("token", data.idToken);

    setProfileComplete(true);
alert("Profile updated successfully!");
setPage("welcome");
  } catch (error) {
    setError(error.message);
  }
};

    
  if (page === "profile") {
  return (
    <div className="profile-page">
      <h2>Winners never quit, Quitters never win.</h2>

      <div className="profile-card">
        <h3>Your Profile is 64% completed</h3>
        <p>
          Complete Profile has higher chances of landing a job now
        </p>

        <button onClick={() => setPage("welcome")}>
          Cancel
        </button>

        <hr />

        <h3>Contact Details</h3>

        <form onSubmit={handleUpdateProfile}>
  <label>Full Name:</label>
  <input
    type="text"
    placeholder="Enter your full name"
    value={fullName}
    onChange={(e) => setFullName(e.target.value)}
    required
  />

  <label>Profile Photo URL:</label>
  <input
    type="url"
    placeholder="Enter profile photo URL"
    value={photoURL}
    onChange={(e) => setPhotoURL(e.target.value)}
  />

  {error && <p className="error">{error}</p>}

  <button type="submit">Update</button>
</form>
      </div>
    </div>
  );
}

  // Welcome Screen
 if (page === "welcome") {
  return (
    <div className="welcome-page">
      <h2>Welcome to Expense Tracker!!!</h2>

    <div className="profile-status">
  {profileComplete ? (
    <>
      <p>Your profile is complete!</p>
      <a href="#" onClick={(e) => {
        e.preventDefault();
        setPage("profile");
      }}>
        Edit Profile
      </a>
    </>
  ) : (
    <>
      <p>Your profile is incomplete.</p>
      <a href="#" onClick={(e) => {
        e.preventDefault();
        setPage("profile");
      }}>
        Complete Now
      </a>
    </>
  )}
</div>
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
