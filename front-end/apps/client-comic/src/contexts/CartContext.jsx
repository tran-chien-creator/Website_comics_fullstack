import { createContext, useContext, useEffect, useState } from "react";
import {
  addToCartApi,
  getCartApi,
  mergeGuestCartApi,
  removeFromCartApi,
  updateCartQtyApi,
  clearCartApi,
} from "../apis/cartApi";
import { ensureGuestToken, getGuestToken } from "../utils/cartLocal";

const CartContext = createContext();

export const CartProvider = ({ children, isLoggedIn }) => {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);

  const syncCart = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      ensureGuestToken();
      const res = await getCartApi();
      setCartItems(res.data?.items || []);
    } catch {
      setCartItems([]);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    const run = async () => {
      if (isLoggedIn) {
        const guestToken = getGuestToken();

        if (guestToken) {
          try {
            await mergeGuestCartApi(guestToken);
          } catch {
            //
          }
        }
      }

      await syncCart();
    };

    run();
  }, [isLoggedIn]);

  const addToCart = async (product, quantity) => {
    try {
      await addToCartApi({
        comicId: product._id ?? product.id,
        quantity,
      });
      await syncCart(true);
    } catch (err) {
      console.error("Lỗi thêm giỏ hàng API:", err);
      throw err;
    }
  };

  const removeFromCart = async (comicId) => {
    try {
      await removeFromCartApi(comicId);
      await syncCart(true);
    } catch (err) {
      console.error("Lỗi xóa sản phẩm API:", err);
      throw err;
    }
  };

  const updateQuantity = async (comicId, newQty) => {
    if (newQty < 1) return removeFromCart(comicId);
    try {
      await updateCartQtyApi({ comicId, quantity: newQty });
      await syncCart(true);
    } catch (err) {
      console.error("Lỗi cập nhật số lượng API:", err);
      throw err;
    }
  };
  const clearCart = async () => {
    try {
      await clearCartApi();
      setCartItems([]);
    } catch (err) {
      console.error("Lỗi clear cart:", err);
    }
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        loading,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

/* eslint-disable react-refresh/only-export-components */
export const useCart = () => useContext(CartContext);
