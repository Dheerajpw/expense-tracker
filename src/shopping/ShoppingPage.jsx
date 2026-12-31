
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
  toggleCart,
  addToCart,
  increaseQuantity,
  decreaseQuantity,
  removeFromCart,
  sendCartData,
} from "./cartSlice";

const products = [
  {
    id: 1,
    name: "Laptop",
    price: 50000,
  },
  {
    id: 2,
    name: "Headphones",
    price: 2000,
  },
  {
    id: 3,
    name: "Keyboard",
    price: 1500,
  },
];

function ShoppingPage() {
  const dispatch = useDispatch();

  const isCartVisible = useSelector(
    (state) => state.cart.isCartVisible
  );

  const items = useSelector(
    (state) => state.cart.items
  );

  const fetchStatus = useSelector(
    (state) => state.cart.fetchStatus
  );

  const userId = useSelector(
    (state) => state.auth.userId
  );

  // Save cart changes to Firebase
  useEffect(() => {
    if (fetchStatus !== "succeeded" || !userId) {
      return;
    }

    dispatch(sendCartData(items));
  }, [items, fetchStatus, userId, dispatch]);

  // Total Cart Quantity
  const cartCount = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return (
    <div className="shopping-page">
      <h2>Shopping Page</h2>

      <button onClick={() => dispatch(toggleCart())}>
        🛒 My Cart ({cartCount})
      </button>

      <h3>Available Products</h3>

      <div className="product-list">
        {products.map((product) => (
          <div className="product-card" key={product.id}>
            <h3>{product.name}</h3>

            <p>
              ₹{product.price.toLocaleString("en-IN")}
            </p>

            <button
              onClick={() => dispatch(addToCart(product))}
            >
              Add to Cart
            </button>
          </div>
        ))}
      </div>

      {isCartVisible && (
        <div className="cart-box">
          <h3>My Cart ({cartCount})</h3>

          {items.length === 0 ? (
            <p>Your cart is currently empty.</p>
          ) : (
            items.map((item) => (
              <div className="cart-item" key={item.id}>
                <div>
                  <strong>{item.name}</strong>

                  <p>
                    ₹{item.price.toLocaleString("en-IN")}
                  </p>

                  <p>Quantity: {item.quantity}</p>
                </div>

                <div className="cart-item-actions">
                  <button
                    onClick={() =>
                      dispatch(decreaseQuantity(item.id))
                    }
                  >
                    -
                  </button>

                  <button
                    onClick={() =>
                      dispatch(increaseQuantity(item.id))
                    }
                  >
                    +
                  </button>

                  <button
                    onClick={() =>
                      dispatch(removeFromCart(item.id))
                    }
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default ShoppingPage;
