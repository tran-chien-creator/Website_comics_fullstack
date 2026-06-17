import { useState, useEffect, useCallback } from "react";
import { FavoritesProvider, useFavorites } from "../contexts/FavoritesContext";
import logo from "../assets/logo.png";
import { CartProvider, useCart } from "../contexts/CartContext";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import LoginPopup from "../components/AuthPopup";
import { getAllCategories } from "../apis/categoriesApi.js";
import { getMeApi, logoutApi } from "../apis/authApi.js";
import ComicsAPI from "../apis/content-comics-api/ComicsApi.js";
import { resolveMediaUrl } from "../utils/mediaUrl.js";
import {
  Menu,
  X,
  ShoppingCart,
  User,
  Search,
  Heart,
  BookOpen,
  Facebook,
  Instagram,
  Youtube,
  MapPin,
  Phone,
  Mail,
  ChevronDown,
} from "lucide-react";

/* ───────── Default avatar SVG ───────── */
const DEFAULT_AVATAR =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" fill="none">
        <rect width="96" height="96" rx="48" fill="#E5E7EB"/>
        <circle cx="48" cy="38" r="18" fill="#9CA3AF"/>
        <path d="M18 82c5.7-15 18-22 30-22s24.3 7 30 22" fill="#9CA3AF"/>
      </svg>
    `);

/* ───────── API Search - Tìm kiếm dữ liệu thực từ API ───────── */
/** Tìm kiếm truyện thực: gọi API searchComics, tối đa 4 kết quả */
const searchRealComics = async (keyword) => {
  if (!keyword.trim()) return [];
  try {
    const res = await ComicsAPI.searchComics(keyword);
    const comics = res?.data || [];
    // Format dữ liệu từ API để phù hợp với component SearchSuggestion
    return comics.slice(0, 4).map((comic) => ({
      _id: comic._id,
      name: comic.name,
      slug: comic.slug,
      price: comic.price || 0,
      image:
        resolveMediaUrl(comic.thumbnail) ||
        "https://via.placeholder.com/80x80?text=Comic",
    }));
  } catch (err) {
    console.error("Lỗi tìm kiếm truyện:", err);
    return [];
  }
};

/** Format giá tiền VNĐ */
const formatPrice = (price) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    price,
  );

/* ───────── SearchSuggestion Component ───────── */
const SearchSuggestion = ({ suggestions, isVisible, onSelect }) => {
  if (!isVisible) return null;

  return (
    <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
      {suggestions.length === 0 ? (
        <div className="flex items-center gap-2 px-4 py-3 text-sm text-gray-500">
          <Search size={14} className="shrink-0 text-gray-400" />
          Không có truyện phù hợp
        </div>
      ) : (
        <ul>
          {suggestions.map((comic, index) => (
            <li key={comic._id}>
              <Link
                to={`/comic/${comic.slug}`}
                /* onMouseDown chạy trước onBlur của input →
                   preventDefault giữ focus, click vẫn kích hoạt bình thường */
                onMouseDown={(e) => e.preventDefault()}
                onClick={onSelect}
                className={`flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-blue-50 ${
                  index !== suggestions.length - 1
                    ? "border-b border-gray-100"
                    : ""
                }`}
              >
                {/* Ảnh bìa */}
                <img
                  src={comic.image}
                  alt={comic.name}
                  className="h-20 w-16 shrink-0 rounded-lg border border-gray-100 object-cover"
                  onError={(e) => {
                    e.currentTarget.src =
                      "https://placehold.co/80x80?text=No+Image";
                  }}
                />
                {/* Thông tin */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-800">
                    {comic.name}
                  </p>
                  <p className="text-xs font-semibold text-red-600">
                    {formatPrice(comic.price)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/* ───────── Helpers ───────── */
const getAuthState = () => {
  if (typeof window === "undefined") return { isLoggedIn: false, avatar: "" };
  return {
    isLoggedIn: !!localStorage.getItem("accessToken"),
    avatar: localStorage.getItem("userAvatar") || "",
  };
};

/* ───────── Nav / footer config ───────── */
const NAV_ITEMS = [
  { label: "Trang Chủ", to: "/" },
  {
    label: "Danh Mục",
    to: "/categories",
    children: [
      { label: "Tất Cả Truyện", to: "/categories", end: true },
      { label: "Truyện Việt Nam", to: "/categories/viet-nam" },
      { label: "Truyện Nhật Bản", to: "/categories/nhat-ban" },
      { label: "Truyện Trung Quốc", to: "/categories/trung-quoc" },
      { label: "Truyện Hàn Quốc", to: "/categories/han-quoc" },
    ],
  },
  { label: "Về Chúng Tôi", to: "/about" },
  { label: "Liên Hệ", to: "/contact" },
];

const FOOTER_CATEGORIES = [
  { label: "Manga Nhật Bản", to: "/categories/nhat-ban" },
  { label: "Manhwa Hàn Quốc", to: "/categories/han-quoc" },
  { label: "Manhua Trung Quốc", to: "/categories/trung-quoc" },
  { label: "Truyện Việt Nam", to: "/categories/viet-nam" },
];

const FOOTER_SUPPORTS = [
  { label: "Hướng dẫn đặt hàng", to: "/support/order-guide" },
  { label: "Chính sách đổi trả", to: "/support/returns" },
  { label: "Tra cứu đơn hàng", to: "/support/order-tracking" },
  { label: "Câu hỏi thường gặp", to: "/support/faq" },
  { label: "Chính sách bảo mật", to: "/privacy" },
  { label: "Điều khoản dịch vụ", to: "/terms" },
];

/* ───────── NavLink class helpers ───────── */
const linkClass = ({ isActive }) =>
  [
    "group relative inline-flex items-center px-1 py-1 leading-none transition-colors",
    isActive ? "text-blue-600" : "text-gray-700 hover:text-blue-500",
  ].join(" ");

const underlineClass = ({ isActive }) =>
  [
    "absolute left-1/2 -bottom-2 h-[3px] w-7 -translate-x-1/2 origin-center rounded-full bg-blue-500 transition-transform duration-300",
    isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
  ].join(" ");

/* ───────── IconButtons Component ───────── */
const IconButtons = ({ isLoggedIn, userAvatar, handleLogout, setOpenAuth }) => {
  const { favorites } = useFavorites();
  const { cartCount } = useCart();

  return (
    <>
      {/* Wishlist */}
      <Link
        to="/user/wishlist"
        className="relative flex items-center justify-center text-gray-700 transition hover:text-red-500"
        aria-label="Yêu thích"
      >
        <Heart size={22} />
        {favorites.length > 0 && (
          <span className="absolute -right-2 -top-2 rounded-full bg-red-500 px-1 text-xs text-white leading-none py-0.5">
            {favorites.length}
          </span>
        )}
      </Link>
      {/* Cart */}
      <Link
        to="/cart"
        className="relative flex items-center justify-center text-gray-700 transition hover:text-red-500"
        aria-label="Giỏ hàng"
      >
        <ShoppingCart size={22} />
        {cartCount > 0 && (
          <span className="absolute -right-2 -top-2 rounded-full bg-red-500 px-1 text-xs text-white leading-none py-0.5">
            {cartCount}
          </span>
        )}
      </Link>
      {/* User */}
      <div className="relative group flex items-center justify-center">
        <button
          type="button"
          onClick={() => {
            if (!isLoggedIn) setOpenAuth(true);
          }}
          className="flex items-center justify-center text-gray-700 transition hover:text-blue-500"
          aria-label="Tài khoản"
        >
          {isLoggedIn ? (
            <img
              src={resolveMediaUrl(userAvatar) || DEFAULT_AVATAR}
              alt="Avatar"
              className="h-8 w-8 rounded-full border border-gray-200 object-cover"
              onError={(e) => {
                e.currentTarget.src = DEFAULT_AVATAR;
              }}
            />
          ) : (
            <User size={22} />
          )}
        </button>

        {/* Dropdown khi đã đăng nhập */}
        {isLoggedIn && (
          <div
            className="absolute left-50 top-full z-50 w-44 pt-2
                        opacity-0 invisible translate-y-2
                        transition-all duration-200
                        group-hover:opacity-100 group-hover:visible group-hover:translate-y-0"
          >
            <div className="rounded-xl border bg-white p-2 shadow-lg">
              {[
                { label: "Quản lý tài khoản", to: "/user/profile" },
                { label: "Lịch sử đơn hàng", to: "/user/order-histories" },
                { label: "Danh Sách Yêu Thích", to: "/user/wishlist" },
              ].map((item) => (
                <NavLink
                  key={item.label}
                  to={item.to}
                  className={({ isActive }) =>
                    `block rounded-lg px-3 py-2 text-sm transition ${
                      isActive
                        ? "bg-blue-50 text-blue-600"
                        : "text-gray-700 hover:bg-gray-100"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <button
                type="button"
                onClick={handleLogout}
                className="block w-full rounded-lg px-3 py-2 text-left text-sm text-gray-700 transition hover:bg-gray-100"
              >
                Đăng Xuất
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

/* ───────── Main Layout Component ───────── */
export default function ClientLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const qFromUrl = searchParams.get("q") || "";

  const [{ isLoggedIn, avatar: userAvatar }, setAuthState] =
    useState(getAuthState);

  const [isOpen, setIsOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const [isMobileCatOpen, setIsMobileCatOpen] = useState(false);
  const [openAuth, setOpenAuth] = useState(false);
  const [searchDraft, setSearchDraft] = useState(qFromUrl);
  const [categories, setCategories] = useState([]);

  /* ── Search suggestion states ── */
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestion, setShowSuggestion] = useState(false);

  // Lấy dữ liệu danh sách danh mục
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await getAllCategories();
        setCategories(res.data || []);
      } catch (error) {
        console.error("Lỗi lấy categories:", error);
      }
    };
    fetchCategories();
  }, []);

  /* Cập nhật gợi ý khi searchDraft thay đổi */
  useEffect(() => {
    if (searchDraft.trim().length >= 1) {
      setSuggestions([]); // Reset trước khi tìm kiếm
      setShowSuggestion(true);

      // Gọi API tìm kiếm
      searchRealComics(searchDraft).then((results) => {
        setSuggestions(results);
      });
    } else {
      setSuggestions([]);
      setShowSuggestion(false);
    }
  }, [searchDraft]);

  /* Đóng suggestion khi chuyển trang */
  useEffect(() => {
    setShowSuggestion(false);
  }, [location.pathname]);

  /* Scroll-to-top button */
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 300);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Lắng nghe thay đổi auth */
  useEffect(() => {
    const sync = () => setAuthState(getAuthState());
    window.addEventListener("storage", sync);
    window.addEventListener("auth-change", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("auth-change", sync);
    };
  }, []);

  /* Bootstrap auth */
  useEffect(() => {
    const bootstrapAuth = async () => {
      const token = localStorage.getItem("accessToken");
      if (!token) return;
      try {
        const res = await getMeApi();
        const avatar = res?.data?.user?.avatar || "";
        localStorage.setItem("userAvatar", avatar);
        setAuthState({ isLoggedIn: true, avatar });
      } catch {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("userAvatar");
        setAuthState({ isLoggedIn: false, avatar: "" });
      }
    };
    bootstrapAuth();
  }, []);

  // Tự đóng dropdown danh mục
  useEffect(() => {
    setIsCategoryMenuOpen(false);
  }, [location.pathname]);

  /* Đóng dropdown Danh Mục mobile khi đóng toàn bộ menu mobile */
  useEffect(() => {
    if (!isOpen) setIsMobileCatOpen(false);
  }, [isOpen]);

  const submitSearch = useCallback(() => {
    const q = searchDraft.trim();
    if (!q) return;
    setShowSuggestion(false);
    navigate(`/search?q=${encodeURIComponent(q)}`);
    setSearchDraft("");
    setIsOpen(false);
    document.activeElement?.blur();
  }, [searchDraft, navigate]);

  /* Bấm vào 1 gợi ý → đóng dropdown + reset input */
  const handleSuggestionSelect = useCallback(() => {
    setShowSuggestion(false);
    setSearchDraft("");
    setIsOpen(false);
  }, []);

  const handleLogout = async () => {
    try {
      await logoutApi();
    } catch {
      // Không chặn logout phía client nếu API lỗi.
    } finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("userAvatar");
      window.dispatchEvent(new Event("auth-change"));
      setAuthState({ isLoggedIn: false, avatar: "" });
      navigate("/");
      window.location.reload();
    }
  };

  return (
    <FavoritesProvider isLoggedIn={isLoggedIn}>
      <CartProvider isLoggedIn={isLoggedIn}>
        <>
          {/* ───────────── HEADER ───────────── */}
          <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white shadow-sm">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
              {/* Logo */}
              <Link to="/" className="flex flex-col items-start gap-1">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl overflow-hidden">
                  <img src={logo} alt="logo" className="h-full w-full" />
                </div>
                <div className="relative w-44 overflow-hidden rounded-lg">
                  <span
                    className="pointer-events-none absolute inset-y-0 left-0 z-10 w-7 rounded-l-lg bg-gradient-to-r from-white to-transparent"
                    aria-hidden
                  />
                  <span
                    className="pointer-events-none absolute inset-y-0 right-0 z-10 w-7 rounded-r-lg bg-gradient-to-l from-white to-transparent"
                    aria-hidden
                  />
                  <div className="animate-marquee whitespace-nowrap text-[13px] font-semibold text-gray-800">
                    Fox Manga • Khám phá Manga • Đọc mọi lúc mọi nơi • Thế giới
                    truyện tranh của bạn
                  </div>
                </div>
              </Link>

              {/* Desktop nav */}
              <nav className="hidden items-center gap-8 text-sm md:flex">
                {NAV_ITEMS.map((item) => {
                  if (item.children) {
                    return (
                      <div
                        key={item.label}
                        className="group relative"
                        onMouseEnter={() => setIsCategoryMenuOpen(true)}
                        onMouseLeave={() => setIsCategoryMenuOpen(false)}
                      >
                        <NavLink to={item.to} className={linkClass}>
                          {({ isActive }) => (
                            <>
                              <span>{item.label}</span>
                              <span className={underlineClass({ isActive })} />
                            </>
                          )}
                        </NavLink>

                        <div
                          className={`absolute left-0 top-8 z-30 w-48 rounded-xl border bg-white p-2 shadow-lg transition-all duration-200 ${
                            isCategoryMenuOpen
                              ? "visible translate-y-0 opacity-100"
                              : "invisible -translate-y-1 opacity-0"
                          }`}
                        >
                          {[
                            { name: "Tất Cả Truyện", slug: "" },
                            ...categories,
                          ].map((cat) => (
                            <NavLink
                              key={cat._id || cat.slug}
                              to={`/categories/${cat.slug || ""}`}
                              end={!cat.slug}
                              className={({ isActive }) =>
                                `block rounded-lg px-3 py-2 text-sm transition ${
                                  isActive
                                    ? "bg-blue-50 text-blue-600"
                                    : "text-gray-700 hover:bg-gray-100"
                                }`
                              }
                            >
                              {cat.name}
                            </NavLink>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <NavLink
                      key={item.label}
                      to={item.to}
                      end={item.to === "/"}
                      className={linkClass}
                    >
                      {({ isActive }) => (
                        <>
                          <span>{item.label}</span>
                          <span className={underlineClass({ isActive })} />
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </nav>

              {/* Desktop: search + icons */}
              <div className="hidden items-center gap-3 md:flex">
                {/* ── Desktop Search với Suggestion ── */}
                <div className="relative">
                  <form
                    className="flex w-48 items-center rounded-full border bg-white px-3 py-1 transition-all duration-300 focus-within:w-64"
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitSearch();
                    }}
                  >
                    <input
                      value={searchDraft}
                      onChange={(e) => setSearchDraft(e.target.value)}
                      onFocus={() => {
                        if (searchDraft.trim().length >= 1)
                          setShowSuggestion(true);
                      }}
                      onBlur={() => setShowSuggestion(false)}
                      placeholder="Tìm kiếm..."
                      className="w-full bg-transparent text-sm outline-none"
                      aria-label="Tìm kiếm truyện"
                      autoComplete="off"
                    />
                    <button
                      type="submit"
                      className="ml-2 flex items-center justify-center p-2 text-gray-400 transition hover:text-blue-500"
                      aria-label="Tìm kiếm"
                    >
                      <Search size={18} />
                    </button>
                  </form>

                  {/* Dropdown gợi ý – Desktop */}
                  <SearchSuggestion
                    suggestions={suggestions}
                    isVisible={showSuggestion}
                    onSelect={handleSuggestionSelect}
                  />
                </div>

                <IconButtons
                  isLoggedIn={isLoggedIn}
                  userAvatar={userAvatar}
                  handleLogout={handleLogout}
                  setOpenAuth={setOpenAuth}
                />
              </div>

              {/* Mobile: icons + hamburger */}
              <div className="flex items-center gap-3 md:hidden">
                <IconButtons
                  isLoggedIn={isLoggedIn}
                  userAvatar={userAvatar}
                  handleLogout={handleLogout}
                  setOpenAuth={setOpenAuth}
                />
                <button
                  type="button"
                  onClick={() => setIsOpen((prev) => !prev)}
                  aria-label="Mở menu"
                >
                  {isOpen ? <X size={22} /> : <Menu size={22} />}
                </button>
              </div>
            </div>

            {/* Mobile menu */}
            {isOpen && (
              <div className="border-t bg-white px-4 pb-4 md:hidden">
                {/* ── Mobile Search với Suggestion ── */}
                <div className="relative mb-3">
                  <form
                    className="flex items-center rounded-full border bg-gray-50 px-3 py-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitSearch();
                    }}
                  >
                    <Search size={16} className="text-gray-400 shrink-0" />
                    <input
                      value={searchDraft}
                      onChange={(e) => setSearchDraft(e.target.value)}
                      onFocus={() => {
                        if (searchDraft.trim().length >= 1)
                          setShowSuggestion(true);
                      }}
                      onBlur={() => setShowSuggestion(false)}
                      className="w-full bg-transparent px-2 text-sm outline-none"
                      placeholder="Tìm kiếm truyện..."
                      aria-label="Tìm kiếm truyện"
                      autoComplete="off"
                    />
                  </form>

                  {/* Dropdown gợi ý – Mobile */}
                  <SearchSuggestion
                    suggestions={suggestions}
                    isVisible={showSuggestion}
                    onSelect={handleSuggestionSelect}
                  />
                </div>

                {/* Nav items */}
                {NAV_ITEMS.map((item) => (
                  <div key={item.label}>
                    {item.children ? (
                      <>
                        <div className="flex items-center justify-between border-b py-2">
                          <NavLink
                            to={item.to}
                            onClick={() => {
                              setIsOpen(false);
                              setIsMobileCatOpen(false);
                            }}
                            className={({ isActive }) =>
                              `flex-1 text-sm transition ${isActive ? "text-blue-600" : "text-gray-700 hover:text-blue-500"}`
                            }
                          >
                            {item.label}
                          </NavLink>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsMobileCatOpen((v) => !v);
                            }}
                            className="ml-3 text-gray-500 hover:text-blue-500 transition"
                            aria-label="Mở/đóng danh mục con"
                          >
                            <ChevronDown
                              size={14}
                              className={`transition-transform duration-200 ${isMobileCatOpen ? "rotate-180" : ""}`}
                            />
                          </button>
                        </div>

                        {isMobileCatOpen && (
                          <div className="ml-3 border-l border-gray-100 pl-3 mb-1">
                            {[
                              { name: "Tất Cả Truyện", slug: "" },
                              ...categories,
                            ].map((cat) => (
                              <NavLink
                                key={cat._id || cat.slug}
                                to={`/categories/${cat.slug || ""}`}
                                onClick={() => {
                                  setIsOpen(false);
                                  setIsMobileCatOpen(false);
                                }}
                                className={({ isActive }) =>
                                  `block py-2 text-sm transition ${
                                    isActive
                                      ? "text-blue-600"
                                      : "text-gray-600 hover:text-blue-500"
                                  }`
                                }
                              >
                                {cat.name}
                              </NavLink>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <NavLink
                        to={item.to}
                        end={item.to === "/"}
                        onClick={() => setIsOpen(false)}
                        className={({ isActive }) =>
                          `block border-b py-2 text-sm transition ${
                            isActive
                              ? "text-blue-600"
                              : "text-gray-700 hover:text-blue-500"
                          }`
                        }
                      >
                        {item.label}
                      </NavLink>
                    )}
                  </div>
                ))}
              </div>
            )}
          </header>

          {/* ───────────── MAIN ───────────── */}
          <main>
            <Outlet />
          </main>

          {/* ───────────── FOOTER ───────────── */}
          <footer className="border-t border-gray-200 bg-white text-gray-700">
            <div className="mx-auto max-w-7xl px-4 py-12">
              <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
                {/* Brand */}
                <div>
                  <div className="mb-4 flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500 text-white">
                      <BookOpen className="h-4 w-5" />
                    </div>
                    <span className="text-lg font-bold">Comic Store</span>
                  </div>
                  <p className="mb-5 text-sm leading-relaxed text-gray-600">
                    Thiên đường truyện tranh Việt Nam. Manga, Manhwa, Manhua và
                    hơn thế nữa — giao hàng toàn quốc.
                  </p>
                  <div className="flex gap-3">
                    {[
                      {
                        icon: <Facebook size={16} />,
                        label: "Facebook",
                        href: "https://facebook.com",
                        cls: "text-blue-600 hover:bg-blue-600 hover:text-white border-blue-600",
                      },
                      {
                        icon: <Instagram size={16} />,
                        label: "Instagram",
                        href: "https://instagram.com",
                        cls: "text-pink-500 hover:bg-pink-500 hover:text-white border-pink-500",
                      },
                      {
                        icon: <Youtube size={16} />,
                        label: "Youtube",
                        href: "https://youtube.com",
                        cls: "text-red-500 hover:bg-red-500 hover:text-white border-red-500",
                      },
                    ].map(({ icon, label, href, cls }) => (
                      <a
                        key={label}
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={label}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${cls}`}
                      >
                        {icon}
                      </a>
                    ))}
                  </div>
                </div>

                {/* Danh mục */}
                <div>
                  <h4 className="mb-4 font-semibold">Danh mục truyện</h4>
                  <ul className="space-y-2.5">
                    {FOOTER_CATEGORIES.map((item) => (
                      <li key={item.label}>
                        <NavLink
                          to={item.to}
                          className={({ isActive }) =>
                            `inline-block text-sm transition-all duration-200 hover:translate-x-1.5 ${
                              isActive
                                ? "text-blue-600"
                                : "text-gray-600 hover:text-gray-900"
                            }`
                          }
                        >
                          {item.label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Hỗ trợ */}
                <div>
                  <h4 className="mb-4 font-semibold">Hỗ trợ khách hàng</h4>
                  <ul className="space-y-2.5">
                    {FOOTER_SUPPORTS.map((item) => (
                      <li key={item.label}>
                        <NavLink
                          to={item.to}
                          className={({ isActive }) =>
                            `inline-block text-sm transition-all duration-200 hover:translate-x-1.5 ${
                              isActive
                                ? "text-blue-600"
                                : "text-gray-600 hover:text-gray-900"
                            }`
                          }
                        >
                          {item.label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Liên hệ */}
                <div>
                  <h4 className="mb-4 font-semibold">Liên hệ</h4>
                  <ul className="space-y-3">
                    {[
                      {
                        icon: <MapPin size={15} />,
                        text: "123 Đường Sách, Q.1, TP.HCM",
                      },
                      {
                        icon: <Phone size={15} />,
                        text: "1800 1234 (miễn phí)",
                      },
                      { icon: <Mail size={15} />, text: "hello@comicstore.vn" },
                    ].map(({ icon, text }) => (
                      <li
                        key={text}
                        className="flex items-start gap-2.5 text-sm text-gray-600"
                      >
                        <span className="mt-0.5 shrink-0 text-blue-500">
                          {icon}
                        </span>
                        {text}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-5 rounded-lg bg-gray-100 px-4 py-3">
                    <p className="mb-1.5 text-xs font-semibold text-gray-800">
                      Giờ làm việc
                    </p>
                    <p className="text-xs text-gray-600">
                      Thứ 2 – Thứ 6: 8:00 – 21:00
                    </p>
                    <p className="text-xs text-gray-600">
                      Thứ 7 – CN: 9:00 – 18:00
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom bar */}
            <div className="border-t border-gray-200">
              <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-gray-500 sm:flex-row">
                <p>© 2026 Comic Store. Bảo lưu mọi quyền.</p>
                <div className="flex items-center gap-4">
                  <Link
                    to="/privacy"
                    className="transition hover:text-gray-900"
                  >
                    Chính sách bảo mật
                  </Link>
                  <Link to="/terms" className="transition hover:text-gray-900">
                    Điều khoản
                  </Link>
                  <Link
                    to="/sitemap"
                    className="transition hover:text-gray-900"
                  >
                    Sitemap
                  </Link>
                </div>
              </div>
            </div>
          </footer>

          {/* ───────────── SCROLL TO TOP ───────────── */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className={`fixed bottom-6 right-6 z-50 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg transition-all duration-300 hover:scale-110 hover:bg-blue-700 active:scale-95 ${
              showTop
                ? "translate-y-0 opacity-100"
                : "pointer-events-none translate-y-4 opacity-0"
            }`}
            aria-label="Lên đầu trang"
          >
            <svg
              width="18"
              height="18"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 15l7-7 7 7"
              />
            </svg>
          </button>

          {/* Auth popup */}
          <LoginPopup isOpen={openAuth} onClose={() => setOpenAuth(false)} />
        </>
      </CartProvider>
    </FavoritesProvider>
  );
}
