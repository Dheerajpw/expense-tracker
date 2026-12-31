import { useDispatch, useSelector } from "react-redux";
import { toggleCart } from "./cartSlice";

function ShoppingPage() {
  const dispatch = useDispatch();

  const isCartVisible = useSelector(
    (state) => state.cart.isCartVisible
  );

  return (
    <div className="shopping-page">
      <h2>Shopping Page</h2>

      <button onClick={() => dispatch(toggleCart())}>
        {isCartVisible ? "Hide My Cart" : "My Cart"}
      </button>

      {isCartVisible && (
        <div className="cart-box">
          <h3>My Cart</h3>
          <p>Your cart is currently empty.</p>
        </div>
      )}
    </div>
  );
}

export default ShoppingPage;