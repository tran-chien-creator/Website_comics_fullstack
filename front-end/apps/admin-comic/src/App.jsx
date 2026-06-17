import { Routes, Route, Navigate } from "react-router-dom";
import AdminLayout from "./components/layouts/AdminLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Dashboard from "./pages/DashBoard";
// Comics
import Categories from "./pages/content-comics/categories/Categories";
import CreateCategory from "./pages/content-comics/categories/CreateCategory";
import UpdateCategory from "./pages/content-comics/categories/UpdateCategory";
import ListGenres from "./pages/content-comics/genres/ListGenres";
import CreateGenres from "./pages/content-comics/genres/CreateGenres";
import UpdateGenres from "./pages/content-comics/genres/UpdateGenres";
import ListComics from "./pages/content-comics/comics/ListComics";
import CreateComic from "./pages/content-comics/comics/CreateComic";
import UpdateComic from "./pages/content-comics/comics/UpdateComic";
import ImportComics from "./pages/content-comics/comics/ImportComics";
// Stocks
import ListStock from "./pages/stocks/ListStock";
import CreateImport from "./pages/stocks/CreateImport";
import ImportStock from "./pages/stocks/ImportStock";
import StockStatistics from "./pages/stocks/StockStatistics";
import ListImports from "./pages/stocks/ListImports";
import ImportDetail from "./pages/stocks/ImportDetail";
import UpdateImport from "./pages/stocks/UpdateImport";
// Suppliers
import ListSuppliers from "./pages/suppliers/ListSuppliers";
import UpdateSupplier from "./pages/suppliers/UpdateSupplier";
import CreateSupplier from "./pages/suppliers/CreateSupplier";
// Users
import ListUsers from "./pages/users/ListUsers";
import CreateUser from "./pages/users/CreateUser";
import UpdateUser from "./pages/users/UpdateUser";
// Comments
import ListComments from "./pages/comments/ListComments";
import CommentDetail from "./pages/comments/CommentDetail";
// Contacts
import ListContacts from "./pages/contacts/ListContacts";
import ReplyContact from "./pages/contacts/ReplyContact";
// Orders
import ListOrders from "./pages/orders/ListOrders";
import OrderDetail from "./pages/orders/OrderDetail";

// Coupons
import ListCoupons from "./pages/coupons/ListCoupons";
import CreateCoupon from "./pages/coupons/CreateCoupon";
import UpdateCoupon from "./pages/coupons/UpdateCoupon";
// Reports
import RevenueReport from "./pages/reports/RevenueReports";

// Settings/Banners
import ListBanners from "./pages/settings/banners/ListBanners";
import CreateBanner from "./pages/settings/banners/CreateBanner";
import UpdateBanner from "./pages/settings/banners/UpdateBanner";

// Login
import AdminLogin from "./pages/LoginTest";
function App() {
  return (
    <Routes>
      <Route path="/login" element={<AdminLogin />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />

        {/* Router - Categories */}
        <Route path="content-comics/categories" element={<Categories />} />
        <Route
          path="content-comics/categories/create"
          element={<CreateCategory />}
        />
        <Route
          path="content-comics/categories/update/:id"
          element={<UpdateCategory />}
        />

        {/* Router - Genres */}
        <Route path="content-comics/genres" element={<ListGenres />} />
        <Route path="content-comics/genres/create" element={<CreateGenres />} />
        <Route
          path="content-comics/genres/update/:id"
          element={<UpdateGenres />}
        />

        {/* Router - Comics */}
        <Route path="/content-comics/comics" element={<ListComics />} />
        <Route path="/content-comics/comics/create" element={<CreateComic />} />
        <Route
          path="/content-comics/comics/import"
          element={<ImportComics />}
        />
        <Route
          path="/content-comics/comics/update/:id"
          element={<UpdateComic />}
        />
        {/* Router - Comments */}
        <Route path="comments/list" element={<ListComments />} />
        <Route path="comments/:id" element={<CommentDetail />} />
        {/* Router - Stocks */}
        <Route path="stocks/list" element={<ListStock />} />
        <Route path="stocks/create" element={<CreateImport />} />
        <Route path="stocks/update_import/:id" element={<UpdateImport />} />
        <Route path="stocks/import_stock/:id" element={<ImportStock />} />
        <Route path="stocks/import_detail/:id" element={<ImportDetail />} />
        <Route path="stocks/statistics" element={<StockStatistics />} />
        <Route path="stocks/list_imports" element={<ListImports />} />

        {/* Router - Suppliers */}
        <Route path="suppliers/list" element={<ListSuppliers />} />
        <Route path="suppliers/create" element={<CreateSupplier />} />
        <Route path="suppliers/update/:id" element={<UpdateSupplier />} />

        {/* Router - Users */}
        <Route path="users/list" element={<ListUsers />} />
        <Route path="users/create" element={<CreateUser />} />
        <Route path="users/update/:id" element={<UpdateUser />} />

        {/* Router - Coupons */}
        <Route path="coupons/list" element={<ListCoupons />} />
        <Route path="coupons/create" element={<CreateCoupon />} />
        <Route path="coupons/update/:id" element={<UpdateCoupon />} />

        {/* Router - Contacts */}
        <Route path="contacts/list" element={<ListContacts />} />
        <Route path="contacts/reply/:id" element={<ReplyContact />} />

        {/* Router - Order */}
        <Route path="orders/list" element={<ListOrders />} />
        <Route path="orders/order_detail/:id" element={<OrderDetail />} />

        {/* Router - Reports */}
        <Route path="reports/all" element={<RevenueReport />} />

        {/* Router - Banners */}
        <Route path="settings/banners" element={<ListBanners />} />
        <Route path="settings/banners/create" element={<CreateBanner />} />
        <Route path="settings/banners/update/:id" element={<UpdateBanner />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
