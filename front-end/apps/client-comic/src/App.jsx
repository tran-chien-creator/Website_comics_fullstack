import { Routes, Route } from "react-router-dom";
import ClientLayout from "./layouts/ClientLayout";
import Index from "./pages/Index";
// Categories
import CategoriesAll from "./pages/Categories/CategoriesAll";
// Comisc
import SearchComics from "./pages/Search/SearchComics";
import ComicDetail from "./pages/Comics/ComicDetail";

// Profile user
import AccountManagement from "./pages/User/ProfileDetail";
import OrderHistories from "./pages/User/OrderHistories";
import RequireAuth from "./components/RequireAuth";
import ChangePassword from "./pages/User/ChangePassword";
import OrderDetail from "./pages/User/OrderDetail";
import CommentDetail from "./pages/User/MyComments/CommentDetail";
import ListComments from "./pages/User/MyComments/ListComments";
import UpdateComment from "./pages/User/MyComments/UpdateComment";

// Wishlist
import FavoritesPage from "./pages/User/WishList";
// Contact
import ContactPage from "./pages/Contact/Contact";

// Cart
import CartPage from "./pages/Cart/Cart";

// Checkout
import CheckoutPage from "./pages/Checkout/Checkout";
import OrderSuccessPage from "./pages/Checkout/OrderSuccess";

function App() {
  return (
    <Routes>
      <Route path="/" element={<ClientLayout />}>
        <Route index element={<Index />} />
        {/* Categories */}
        <Route path="/categories" element={<CategoriesAll />} />
        <Route path="/categories/:slug" element={<CategoriesAll />} />
        {/* Comics */}
        <Route path="/search" element={<SearchComics />} />
        <Route path="/comic/:slug" element={<ComicDetail />} />

        {/* Profile user — cần đăng nhập */}
        <Route element={<RequireAuth />}>
          <Route path="user/profile" element={<AccountManagement />} />
          <Route path="user/order-histories" element={<OrderHistories />} />
          <Route path="user/change-password" element={<ChangePassword />} />
          <Route path="user/order/:id" element={<OrderDetail />} />
          <Route path="user/my-comments" element={<ListComments />} />
          <Route path="user/my-comments/:id" element={<CommentDetail />} />
          <Route
            path="/user/my-comments/:id/edit"
            element={<UpdateComment />}
          />
        </Route>

        {/* Wish list */}
        <Route path="user/wishlist" element={<FavoritesPage />} />

        {/* Contac */}
        <Route path="/contact" element={<ContactPage />} />

        {/* Cart */}
        <Route path="/cart" element={<CartPage />} />

        {/* Checkout */}
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order-success" element={<OrderSuccessPage />} />
      </Route>
    </Routes>
  );
}

export default App;
