
import { useState, useEffect } from "react";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";

import { auth, firebaseConfig } from "./firebase";
import "./App.css";

function App() {
  const [page, setPage] = useState("login");

  const [email, setEmail] = useState("");
  const [resetEmail, setResetEmail] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [fullName, setFullName] = useState("");
  const [photoURL, setPhotoURL] = useState("");

  const [profileComplete, setProfileComplete] = useState(false);

  // Expense States
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Food");
  const [expenses, setExpenses] = useState([]);
  const [expenseLoading, setExpenseLoading] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState(null);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Firebase Database URL
  const databaseURL = firebaseConfig.databaseURL.replace(/\/$/, "");

  // Check Firebase Login, Fetch Profile and Expenses
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const token = await user.getIdToken();

          localStorage.setItem("token", token);

          // Fetch User Profile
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

          // GET Expenses from Firebase
          try {
            const expenseResponse = await fetch(
              `${databaseURL}/expenses/${user.uid}.json?auth=${encodeURIComponent(token)}`
            );

            const expenseData = await expenseResponse.json();

            if (!expenseResponse.ok) {
              throw new Error("Unable to fetch expenses");
            }

            const loadedExpenses = expenseData
              ? Object.entries(expenseData).map(([id, expense]) => ({
                  id,
                  ...expense,
                }))
              : [];

            setExpenses(loadedExpenses);
          } catch (expenseError) {
            console.error("Expense fetch error:", expenseError);
            alert("Unable to load expenses from Firebase.");
          }

          setPage("welcome");
        } catch (error) {
          console.error("Profile fetch error:", error);
        }
      } else {
        localStorage.removeItem("token");
        setExpenses([]);
        setPage("login");
      }
    });

    return () => unsubscribe();
  }, []);

  // Reset Fields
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

      await createUserWithEmailAndPassword(auth, email, password);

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

      const user = userCredential.user;
      const token = await user.getIdToken();

      localStorage.setItem("token", token);

      setFullName(user.displayName || "");
      setPhotoURL(user.photoURL || "");
      setProfileComplete(Boolean(user.displayName));

      resetFields();
      setPage("welcome");
    } catch (error) {
      alert("Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  // Forgot Password
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError("");

    if (!resetEmail.trim()) {
      setError("Please enter your email address");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${firebaseConfig.apiKey}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            requestType: "PASSWORD_RESET",
            email: resetEmail.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        const errorCode = data.error?.message;

        const errorMessages = {
          EMAIL_NOT_FOUND: "No account found with this email.",
          INVALID_EMAIL: "Please enter a valid email address.",
          TOO_MANY_ATTEMPTS_TRY_LATER:
            "Too many attempts. Please try again later.",
          OPERATION_NOT_ALLOWED:
            "Password reset is not enabled in Firebase.",
        };

        throw new Error(
          errorMessages[errorCode] || "Something went wrong: " + errorCode
        );
      }

      alert(
        "Password reset email sent successfully! Please check your inbox."
      );

      setResetEmail("");
      setPage("login");
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Verify Email
  const handleVerifyEmail = async () => {
    try {
      const user = auth.currentUser;

      if (!user) {
        throw new Error("Please login again.");
      }

      const token = await user.getIdToken(true);

      localStorage.setItem("token", token);

      const response = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${firebaseConfig.apiKey}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            requestType: "VERIFY_EMAIL",
            idToken: token,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        const errorCode = data.error?.message;

        const errorMessages = {
          INVALID_ID_TOKEN: "Your session has expired. Please login again.",
          USER_NOT_FOUND: "User account not found. Please login again.",
          EMAIL_NOT_FOUND: "Email address not found.",
          TOO_MANY_ATTEMPTS_TRY_LATER:
            "Too many attempts. Please try again later.",
        };

        throw new Error(
          errorMessages[errorCode] || "Something went wrong: " + errorCode
        );
      }

      alert(
        `Verification email sent to ${data.email}. Please check your inbox.`
      );
    } catch (error) {
      alert(error.message || "Unable to send verification email.");
    }
  };

  // Update Profile
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setLoading(true);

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

      setProfileComplete(Boolean(fullName.trim()));

      alert("Profile updated successfully!");
      setPage("welcome");
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      await signOut(auth);
      localStorage.removeItem("token");
      setExpenses([]);
      setPage("login");
    } catch (error) {
      alert(error.message);
    }
  };

  // Add Expense using POST API
  const handleAddExpense = async (e) => {
    e.preventDefault();

    try {
      setExpenseLoading(true);

      const user = auth.currentUser;

      if (!user) {
        throw new Error("Please login again.");
      }

      const token = await user.getIdToken();

      const newExpense = {
        amount: Number(amount),
        description: description.trim(),
        category: category,
        createdAt: Date.now(),
      };

      const response = await fetch(
        `${databaseURL}/expenses/${user.uid}.json?auth=${encodeURIComponent(token)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(newExpense),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to save expense.");
      }

      // Add expense to screen only after successful response
      const savedExpense = {
        id: data.name,
        ...newExpense,
      };

      setExpenses((prevExpenses) => [
        ...prevExpenses,
        savedExpense,
      ]);

      setAmount("");
      setDescription("");
      setCategory("Food");

      alert("Expense added successfully!");
    } catch (error) {
      console.error("Add expense error:", error);
      alert(error.message || "Unable to add expense.");
    } finally {
      setExpenseLoading(false);
    }
  };

  // Delete Expense using DELETE API
const handleDeleteExpense = async (expenseId) => {
  try {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please login again.");
    }

    const token = await user.getIdToken();

    const response = await fetch(
      `${databaseURL}/expenses/${user.uid}/${expenseId}.json?auth=${encodeURIComponent(token)}`,
      {
        method: "DELETE",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to delete expense.");
    }

    setExpenses((prevExpenses) =>
      prevExpenses.filter((expense) => expense.id !== expenseId)
    );

    console.log("Expense successfuly deleted");
  } catch (error) {
    console.error("Delete expense error:", error);
    alert(error.message);
  }
};

// Edit Expense - Load Existing Details
const handleEditExpense = (expense) => {
  setEditingExpenseId(expense.id);
  setAmount(expense.amount);
  setDescription(expense.description);
  setCategory(expense.category);
};

// Update Expense using PUT API
const handleUpdateExpense = async (e) => {
  e.preventDefault();

  try {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please login again.");
    }

    const token = await user.getIdToken();

    const existingExpense = expenses.find(
      (expense) => expense.id === editingExpenseId
    );

    if (!existingExpense) {
      throw new Error("Expense not found.");
    }

    const updatedExpense = {
      ...existingExpense,
      amount: Number(amount),
      description: description.trim(),
      category: category,
    };

    const response = await fetch(
      `${databaseURL}/expenses/${user.uid}/${editingExpenseId}.json?auth=${encodeURIComponent(token)}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updatedExpense),
      }
    );

    if (!response.ok) {
      throw new Error("Failed to update expense.");
    }

    setExpenses((prevExpenses) =>
      prevExpenses.map((expense) =>
        expense.id === editingExpenseId ? updatedExpense : expense
      )
    );

    setEditingExpenseId(null);
    setAmount("");
    setDescription("");
    setCategory("Food");

    alert("Expense updated successfully!");
  } catch (error) {
    console.error("Update expense error:", error);
    alert(error.message);
  }
};

  // Forgot Password Page
  if (page === "forgot") {
    return (
      <div className="container">
        <div className="signup-box">
          <h2>Forgot Password</h2>

          <p>
            Enter your registered email address.
            We will send you a password reset link.
          </p>

          <form onSubmit={handleForgotPassword}>
            <input
              type="email"
              placeholder="Enter your email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              required
            />

            {error && <p className="error">{error}</p>}

            <button type="submit" disabled={loading}>
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>

          <p>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setError("");
                setResetEmail("");
                setPage("login");
              }}
            >
              Back to Login
            </a>
          </p>
        </div>
      </div>
    );
  }

  // Profile Page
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

            <button type="submit" disabled={loading}>
              {loading ? "Updating..." : "Update"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Welcome Page
  if (page === "welcome") {
    return (
      <div className="welcome-page">
        <button onClick={handleLogout}>
          Logout
        </button>

        <h2>Welcome to Expense Tracker!!!</h2>

        <div className="profile-status">
          <div className="verify-email">
            <button onClick={handleVerifyEmail}>
              Verify Email
            </button>
          </div>

          {profileComplete ? (
            <>
              <p>Your profile is complete!</p>

              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setPage("profile");
                }}
              >
                Edit Profile
              </a>
            </>
          ) : (
            <>
              <p>Your profile is incomplete.</p>

              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setPage("profile");
                }}
              >
                Complete Now
              </a>
            </>
          )}
        </div>

        {/* Add Expense Form */}
        <div className="expense-container">
          <h2>Add Daily Expense</h2>

         <form onSubmit={editingExpenseId ? handleUpdateExpense : handleAddExpense}>
            <input
              type="number"
              placeholder="Enter Amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="0.01"
              step="0.01"
              required
            />

            <input
              type="text"
              placeholder="Enter Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="Food">Food</option>
              <option value="Petrol">Petrol</option>
              <option value="Salary">Salary</option>
              <option value="Shopping">Shopping</option>
              <option value="Other">Other</option>
            </select>

            <button type="submit" disabled={expenseLoading}>
  {expenseLoading
    ? "Please wait..."
    : editingExpenseId
    ? "Update Expense"
    : "Add Expense"}
</button>

{editingExpenseId && (
  <button
    type="button"
    onClick={() => {
      setEditingExpenseId(null);
      setAmount("");
      setDescription("");
      setCategory("Food");
    }}
  >
    Cancel Edit
  </button>
)}
          </form>

          <h2>Your Expenses</h2>

          {expenses.length === 0 ? (
            <p>No expenses added yet.</p>
          ) : (
            expenses.map((expense) => (
              <div className="expense-item" key={expense.id}>
                <p>Amount: ₹{expense.amount}</p>
                <p>Description: {expense.description}</p>
                <p>Category: {expense.category}</p>

                <button onClick={() => handleEditExpense(expense)}>
                  Edit
                </button>

                <button onClick={() => handleDeleteExpense(expense.id)}>
                  Delete
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Login and Signup Page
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
          <p
            className="forgot-password"
            onClick={() => {
              setError("");
              setResetEmail("");
              setPage("forgot");
            }}
          >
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
