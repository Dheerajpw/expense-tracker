import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import ShoppingPage from "./shopping/shoppingPage";
import Notification from "./ui/Notification";
import { showNotification } from "./redux/uiSlice";
import { clearNotification } from "./redux/uiSlice";
import { fetchCart } from "./shopping/cartSlice";

import {
  login,
  logout,
  updateToken,
} from "./redux/authSlice";

import {
  setExpenses,
  addExpense,
  deleteExpense,
  updateExpense,
  clearExpenses,
} from "./redux/expensesSlice";

import { toggleTheme } from "./redux/themeSlice";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";

import { auth, firebaseConfig } from "./firebase";
import "./App.css";

function App() {
  const dispatch = useDispatch();

  // Redux Auth State
  const isAuthenticated = useSelector(
    (state) => state.auth.isAuthenticated
  );

  const authToken = useSelector(
    (state) => state.auth.token
  );

  const userId = useSelector(
    (state) => state.auth.userId
  );

  // Redux Expenses State
  const expenses = useSelector(
    (state) => state.expenses.expenses
  );

  // Redux Theme State
const isDarkMode = useSelector(
  (state) => state.theme.isDarkMode
);
// Redux Notification State
const notification = useSelector(
  (state) => state.ui.notification
);

// Auto clear success and error notifications
useEffect(() => {
  if (!notification || notification.status === "pending") {
    return;
  }

  const timer = setTimeout(() => {
    dispatch(clearNotification());
  }, 3000);

  return () => clearTimeout(timer);
}, [notification, dispatch]);

// Premium State
const [isPremium, setIsPremium] = useState(false);

  // Local UI State
  const [page, setPage] = useState("login");

  const [email, setEmail] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [fullName, setFullName] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [profileComplete, setProfileComplete] = useState(false);

  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Food");

  const [expenseLoading, setExpenseLoading] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState(null);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const databaseURL = firebaseConfig.databaseURL.replace(/\/$/, "");

  // Total Expenses
  const totalExpenses = expenses.reduce(
    (total, expense) => total + Number(expense.amount || 0),
    0
  );

  const showPremiumButton = totalExpenses >= 10000;
  const handleActivatePremium = () => {
  setIsPremium(true);

  dispatch(
    showNotification({
      status: "success",
      title: "Premium Activated",
      message: "You can now use Dark Mode and CSV Export!",
    })
  );
};

  // Refresh Firebase Token
  const refreshToken = async (user) => {
    const token = await user.getIdToken();

    localStorage.setItem("token", token);
    dispatch(updateToken(token));

    return token;
  };

  // Fetch Expenses
  const fetchExpenses = async (uid, token) => {
    const response = await fetch(
      `${databaseURL}/expenses/${uid}.json?auth=${encodeURIComponent(token)}`
    );

    if (!response.ok) {
      throw new Error("Unable to fetch expenses.");
    }

    const expenseData = await response.json();

    const loadedExpenses = expenseData
      ? Object.entries(expenseData).map(([id, expense]) => ({
          id,
          ...expense,
        }))
      : [];

    dispatch(setExpenses(loadedExpenses));
  };

  // Firebase Authentication Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const token = await user.getIdToken();

          localStorage.setItem("token", token);

          dispatch(
            login({
              token,
              userId: user.uid,
            })
          );
await dispatch(fetchCart());

          const profileResponse = await fetch(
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

          const profileData = await profileResponse.json();

          if (profileResponse.ok && profileData.users?.length > 0) {
            const userProfile = profileData.users[0];

            setFullName(userProfile.displayName || "");
            setPhotoURL(userProfile.photoUrl || "");

            setProfileComplete(
              Boolean(userProfile.displayName && userProfile.photoUrl)
            );
          }

          // Fetch Expenses into Redux
          await fetchExpenses(user.uid, token);

          setPage("welcome");
        } catch (err) {
          console.error(err);
          setError(err.message);
        }
      } else {
        localStorage.removeItem("token");

        dispatch(logout());
        dispatch(clearExpenses());

        setProfileComplete(false);
        setFullName("");
        setPhotoURL("");
        setPage("login");
      }
    });

    return () => unsubscribe();
  }, [dispatch]);

  // Reset Form Fields
  const resetFields = () => {
    setEmail("");
    setPassword("");
    setConfirmPassword("");
  };

  // Signup
  const handleSignup = async (e) => {
    e.preventDefault();

    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      resetFields();
      setPage("welcome");
    } catch (err) {
      setError(err.message);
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

      dispatch(
        login({
          token,
          userId: user.uid,
        })
      );
      // Fetch saved cart from Firebase
await dispatch(fetchCart());

      resetFields();
      setPage("welcome");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Forgot Password
  const handleForgotPassword = async (e) => {
    e.preventDefault();

    setError("");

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
            email: resetEmail,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error?.message || "Unable to send password reset email."
        );
      }

      alert("Password reset email sent successfully!");

      setResetEmail("");
      setPage("login");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Verify Email
  const handleVerifyEmail = async () => {
    setError("");

    try {
      const user = auth.currentUser;

      if (!user) {
        throw new Error("Please login first.");
      }

      const token = await user.getIdToken(true);

      localStorage.setItem("token", token);
      dispatch(updateToken(token));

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
        throw new Error(
          data.error?.message || "Unable to send verification email."
        );
      }

      alert("Verification email sent to your email address!");
    } catch (err) {
      setError(err.message);
    }
  };

  // Update Profile
  const handleUpdateProfile = async (e) => {
    e.preventDefault();

    setError("");

    try {
      setLoading(true);

      const user = auth.currentUser;

      if (!user) {
        throw new Error("Please login first.");
      }

      const token = await user.getIdToken();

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
        throw new Error(
          data.error?.message || "Unable to update profile."
        );
      }

      localStorage.setItem("token", data.idToken);
      dispatch(updateToken(data.idToken));

      setProfileComplete(true);
      setPage("welcome");

      alert("Profile updated successfully!");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      await signOut(auth);

      localStorage.removeItem("token");

      dispatch(logout());
      dispatch(clearExpenses());

      setPage("login");
    } catch (err) {
      setError(err.message);
    }
  };
// Add Expense
const handleAddExpense = async (e) => {
  e.preventDefault();

  setError("");

  if (!amount || !description) {
    setError("Please enter amount and description.");
    return;
  }

  try {
    setExpenseLoading(true);

    dispatch(
      showNotification({
        status: "pending",
        title: "Sending Request",
        message: "Adding your expense...",
      })
    );

    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please login first.");
    }

    const token = await refreshToken(user);

    const newExpense = {
      amount: Number(amount),
      description,
      category,
      date: new Date().toISOString(),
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

    if (!response.ok) {
      throw new Error("Unable to add expense.");
    }

    const data = await response.json();

    const savedExpense = {
      id: data.name,
      ...newExpense,
    };

    dispatch(addExpense(savedExpense));

    dispatch(
      showNotification({
        status: "success",
        title: "Success",
        message: "Expense added successfully!",
      })
    );

    setAmount("");
    setDescription("");
    setCategory("Food");

  } catch (err) {
    setError(err.message);

    dispatch(
      showNotification({
        status: "error",
        title: "Error",
        message: err.message,
      })
    );

  } finally {
    setExpenseLoading(false);
  }
};
  // Delete Expense
const handleDeleteExpense = async (expenseId) => {
  setError("");

  try {
    dispatch(
      showNotification({
        status: "pending",
        title: "Sending Request",
        message: "Deleting your expense...",
      })
    );

    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please login first.");
    }

    const token = await refreshToken(user);

    const response = await fetch(
      `${databaseURL}/expenses/${user.uid}/${expenseId}.json?auth=${encodeURIComponent(token)}`,
      {
        method: "DELETE",
      }
    );

    if (!response.ok) {
      throw new Error("Unable to delete expense.");
    }

    dispatch(deleteExpense(expenseId));

    dispatch(
      showNotification({
        status: "success",
        title: "Success",
        message: "Expense deleted successfully!",
      })
    );

  } catch (err) {
    setError(err.message);

    dispatch(
      showNotification({
        status: "error",
        title: "Error",
        message: err.message,
      })
    );
  }
};
  // Select Expense for Editing
  const handleEditExpense = (expense) => {
    setEditingExpenseId(expense.id);

    setAmount(expense.amount);
    setDescription(expense.description);
    setCategory(expense.category);
  };
// Update Expense
const handleUpdateExpense = async (e) => {
  e.preventDefault();

  setError("");

  try {
    setExpenseLoading(true);

    dispatch(
      showNotification({
        status: "pending",
        title: "Sending Request",
        message: "Updating your expense...",
      })
    );

    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please login first.");
    }

    const token = await refreshToken(user);

    const updatedExpense = {
      id: editingExpenseId,
      amount: Number(amount),
      description,
      category,
      date: new Date().toISOString(),
    };

    const response = await fetch(
      `${databaseURL}/expenses/${user.uid}/${editingExpenseId}.json?auth=${encodeURIComponent(token)}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: updatedExpense.amount,
          description: updatedExpense.description,
          category: updatedExpense.category,
          date: updatedExpense.date,
        }),
      }
    );

    if (!response.ok) {
      throw new Error("Unable to update expense.");
    }

    dispatch(updateExpense(updatedExpense));

    dispatch(
      showNotification({
        status: "success",
        title: "Success",
        message: "Expense updated successfully!",
      })
    );

    setEditingExpenseId(null);
    setAmount("");
    setDescription("");
    setCategory("Food");

  } catch (err) {
    setError(err.message);

    dispatch(
      showNotification({
        status: "error",
        title: "Error",
        message: err.message,
      })
    );

  } finally {
    setExpenseLoading(false);
  }
};
// Toggle Theme
const handleToggleTheme = () => {
  dispatch(toggleTheme());
};

// Download Expenses as CSV
const handleDownloadCSV = () => {
  const headers = ["Description", "Category", "Amount", "Date"];

  const rows = expenses.map((expense) => [
    expense.description,
    expense.category,
    expense.amount,
    expense.date
      ? new Date(expense.date).toLocaleDateString("en-IN")
      : "",
  ]);

  const csvContent = [
    headers,
    ...rows,
  ]
    .map((row) =>
      row
        .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "my-expenses.csv";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
};

  // Forgot Password Page
  if (page === "forgot") {
    return (
      <div className="container">
        <h2>Forgot Password</h2>

        {error && <p className="error">{error}</p>}

        <form onSubmit={handleForgotPassword}>
          <input
            type="email"
            placeholder="Enter your email"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Sending..." : "Send Reset Email"}
          </button>
        </form>

        <button onClick={() => setPage("login")}>
          Back to Login
        </button>
      </div>
    );
  }

  // Profile Page
  if (page === "profile") {
    return (
      <div className="container">
        <h2>Complete Your Profile</h2>

        {error && <p className="error">{error}</p>}

        <form onSubmit={handleUpdateProfile}>
          <input
            type="text"
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />

          <input
            type="url"
            placeholder="Profile Photo URL"
            value={photoURL}
            onChange={(e) => setPhotoURL(e.target.value)}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Updating..." : "Update Profile"}
          </button>
        </form>

        <button onClick={() => setPage("welcome")}>
          Back
        </button>
      </div>
    );
  }


  // Welcome / Expense Tracker Page
  if (page === "welcome" && isAuthenticated) {
    return (
      <div className={`dashboard ${isDarkMode ? "dark-theme" : ""}`}>
      <Notification notification={notification} />
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">PERSONAL FINANCE DASHBOARD</p>
            <h1>Welcome back{fullName ? `, ${fullName}` : ""}!</h1>
            <p className="header-subtitle">
              Manage your expenses and stay in control of your money.
            </p>
          </div>

          <div className="header-actions">
            <button className="btn-secondary" onClick={handleVerifyEmail}>
              Verify Email
            </button>
            <button className="btn-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        {error && <p className="error">{error}</p>}

        {!profileComplete && (
          <div className="profile-status">
            <div>
              <strong>Complete your profile</strong>
              <p>Add your name and profile photo to complete your account.</p>
            </div>
            <button
              className="btn-primary"
              onClick={() => setPage("profile")}
            >
              Complete Now
            </button>
          </div>
        )}

        {profileComplete && (
          <div className="profile-status">
            <div className="profile-info">
              {photoURL && (
                <img src={photoURL} alt="Profile" />
              )}
              <div>
                <strong>{fullName}</strong>
                <p>Your profile is complete.</p>
              </div>
            </div>
            <button
              className="btn-secondary"
              onClick={() => setPage("profile")}
            >
              Edit Profile
            </button>
          </div>
        )}

        <main className="dashboard-content">
          <section className="summary-grid">
            <div className="summary-card">
              <div>
                <p className="summary-label">TOTAL EXPENSES</p>
                <h2>₹{totalExpenses.toLocaleString("en-IN")}</h2>
                <p className="summary-note">Your recorded expenses</p>
              </div>
              <div className="summary-icon">₹</div>
            </div>

            <div className="summary-card secondary-card">
              <div>
                <p className="summary-label">TOTAL TRANSACTIONS</p>
                <h2>{expenses.length}</h2>
                <p className="summary-note">Expenses recorded so far</p>
              </div>
              <div className="summary-icon">↗</div>
            </div>
          </section>
          <ShoppingPage />

          {showPremiumButton && (
            <div className="premium-card">
              <div>
                <p className="premium-label">PREMIUM UNLOCKED</p>
                <h3>You've crossed ₹10,000 in expenses!</h3>
                <p>Explore the premium features of Expense Tracker.</p>
              </div>
             {!isPremium ? (
  <button onClick={handleActivatePremium}>
    Activate Premium ✨
  </button>
) : (
  <div className="premium-actions">
    <button onClick={handleToggleTheme}>
      {isDarkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
    </button>

    <button onClick={handleDownloadCSV}>
      📥 Download Expenses CSV
    </button>
  </div>
)}
            </div>
          )}

          <section className="expense-container">
            <div className="section-heading">
              <div>
                <h2>Manage Expenses</h2>
                <p>Add, update and track your expenses.</p>
              </div>
            </div>

            <form
              onSubmit={
                editingExpenseId
                  ? handleUpdateExpense
                  : handleAddExpense
              }
              className="expense-form"
            >
              <input
                type="number"
                placeholder="Amount (₹)"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min="0"
                required
              />

              <input
                type="text"
                placeholder="Expense description"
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

              <button
                className="btn-primary"
                type="submit"
                disabled={expenseLoading}
              >
                {expenseLoading
                  ? "Please wait..."
                  : editingExpenseId
                  ? "Update Expense"
                  : "+ Add Expense"}
              </button>

              {editingExpenseId && (
                <button
                  className="btn-cancel"
                  type="button"
                  onClick={() => {
                    setEditingExpenseId(null);
                    setAmount("");
                    setDescription("");
                    setCategory("Food");
                  }}
                >
                  Cancel
                </button>
              )}
            </form>

            <div className="expense-list-heading">
              <h2>Recent Expenses</h2>
              <span>{expenses.length} transactions</span>
            </div>

            {expenses.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">₹</div>
                <h3>No expenses yet</h3>
                <p>Your expenses will appear here once you add them.</p>
              </div>
            ) : (
              <div className="expense-list">
                {expenses.map((expense) => (
                  <div className="expense-item" key={expense.id}>
                    <div className="expense-category-icon">
                      {expense.category === "Food"
                        ? "🍔"
                        : expense.category === "Petrol"
                        ? "⛽"
                        : expense.category === "Shopping"
                        ? "🛍️"
                        : expense.category === "Salary"
                        ? "💰"
                        : "📁"}
                    </div>

                    <div className="expense-details">
                      <strong>{expense.description}</strong>
                      <span>{expense.category}</span>
                    </div>

                    <div className="expense-amount">
                      ₹{Number(expense.amount).toLocaleString("en-IN")}
                    </div>

                    <div className="expense-actions">
                      <button
                        className="btn-edit"
                        onClick={() => handleEditExpense(expense)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn-delete"
                        onClick={() => handleDeleteExpense(expense.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
    );
  }


  // Login / Signup Page
  return (
    <div className="container">
      <h1>Expense Tracker</h1>

      <h2>
        {page === "signup" ? "Create Account" : "Login"}
      </h2>

      {error && <p className="error">{error}</p>}

      <form
        onSubmit={
          page === "signup"
            ? handleSignup
            : handleLogin
        }
      >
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
            onChange={(e) =>
              setConfirmPassword(e.target.value)
            }
            required
          />
        )}

        <button type="submit" disabled={loading}>
          {loading
            ? "Please wait..."
            : page === "signup"
            ? "Sign Up"
            : "Login"}
        </button>
      </form>

      {page === "login" && (
        <>
          <p>
            Don't have an account?{" "}
            <button onClick={() => {
              setError("");
              setPage("signup");
            }}>
              Sign Up
            </button>
          </p>

          <button onClick={() => {
            setError("");
            setPage("forgot");
          }}>
            Forgot Password?
          </button>
        </>
      )}

      {page === "signup" && (
        <p>
          Already have an account?{" "}
          <button onClick={() => {
            setError("");
            setPage("login");
          }}>
            Login
          </button>
        </p>
      )}
    </div>
  );
}

export default App;