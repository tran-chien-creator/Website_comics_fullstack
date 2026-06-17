import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useCart } from "../../contexts/CartContext";
import {
  Heart,
  ShoppingCart,
  Star,
  ChevronRight,
  Minus,
  Plus,
  Package,
  Truck,
  RotateCcw,
  Shield,
  BookOpen,
  User,
  Calendar,
  Hash,
  Globe,
  Layers,
  Weight,
  Maximize2,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import ProductCard from "../../components/ProductCard";
import AuthPopup from "../../components/AuthPopup";
import ComicsAPI from "../../apis/content-comics-api/ComicsApi";
import { getReviewsApi, createReviewApi } from "../../apis/reviewApi";
import { getMeApi } from "../../apis/authApi";
import { useFavorites } from "../../contexts/FavoritesContext";

// Toast Component (dùng chung cho toàn trang)
const Toast = ({ message, type = "success", isVisible }) => {
  if (!isVisible) return null;

  const bgColor =
    type === "success"
      ? "bg-green-50 border-green-200"
      : "bg-red-50 border-red-200";
  const textColor = type === "success" ? "text-green-700" : "text-red-700";
  const Icon = type === "success" ? CheckCircle : AlertCircle;

  return (
    <div
      className={`fixed top-16 right-6 z-[200] p-4 rounded-2xl border ${bgColor} ${textColor} flex items-center gap-3 shadow-xl max-w-sm animate-slide-in-right`}
    >
      <Icon size={20} />
      <span className="text-sm font-medium leading-tight">{message}</span>
    </div>
  );
};

const formatRating = (rating) => {
  const num = Number(rating || 0);
  return num % 1 === 0 ? num : num.toFixed(1);
};

/* ───────── Helpers ───────── */
const mapApiComicToProduct = (comic) => {
  const image = comic.thumbnail || comic.image || "";
  const normalizedImage = image
    ? image.startsWith("http")
      ? image
      : `http://localhost:5000${image}`
    : "";

  return {
    id: comic._id || comic.comicId || comic.id,
    title: comic.name || comic.title || "Không có tên",
    price: comic.price || 0,
    oldPrice: comic.oldPrice ?? null,
    image: normalizedImage,
    slug: comic.slug || "",
  };
};
const isLoggedIn = () => !!localStorage.getItem("accessToken");

/* ───────── Star rating ───────── */
function Stars({ rating, size = 16 }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => {
        const isFull = s <= Math.floor(rating);
        const isHalf = !isFull && s - rating <= 0.5;

        return (
          <div
            key={s}
            className="relative"
            style={{ width: size, height: size }}
          >
            {/* Star nền (xám) */}
            <Star size={size} className="text-gray-300 absolute top-0 left-0" />

            {/* Star full */}
            {isFull && (
              <Star
                size={size}
                className="fill-yellow-400 text-yellow-400 absolute top-0 left-0"
              />
            )}

            {/* Star half */}
            {isHalf && (
              <div
                className="absolute top-0 left-0 overflow-hidden"
                style={{
                  width: `${(rating - Math.floor(rating)) * 100}%`,
                }}
              >
                <Star size={size} className="fill-yellow-400 text-yellow-400" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ───────── Spec row ───────── */
function SpecRow({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-100 last:border-0">
      <span className="text-blue-500 mt-0.5 shrink-0">{icon}</span>
      <span className="text-sm text-gray-500 w-32 shrink-0">{label}</span>
      <span className="text-sm font-medium text-gray-800">{value}</span>
    </div>
  );
}

/* ───────── Review form ───────── */
function ReviewForm({ onSubmit }) {
  const [rating, setRating] = useState(5);
  const [hovered, setHovered] = useState(0);
  const [text, setText] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSubmit({ rating, text });
    setText("");
    setRating(5);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-6 p-5 border border-gray-100 rounded-xl bg-gray-50"
    >
      <h4 className="text-sm font-semibold text-gray-800 mb-3">
        Viết nhận xét của bạn
      </h4>

      <div className="flex items-center gap-1 mb-3">
        {[1, 2, 3, 4, 5].map((s) => (
          <button
            key={s}
            type="button"
            onMouseEnter={() => setHovered(s)}
            onMouseLeave={() => setHovered(0)}
            onClick={() => setRating(s)}
          >
            <Star
              size={22}
              className={`transition-colors ${
                s <= (hovered || rating)
                  ? "fill-yellow-400 text-yellow-400"
                  : "text-gray-300"
              }`}
            />
          </button>
        ))}
        <span className="text-xs text-gray-400 ml-2">{rating} / 5 sao</span>
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        placeholder="Chia sẻ cảm nhận của bạn về cuốn truyện này..."
        className="w-full border rounded-lg px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-200"
      />

      <button
        type="submit"
        disabled={!text.trim()}
        className="mt-3 px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition"
      >
        Gửi nhận xét
      </button>
    </form>
  );
}

/* ───────── Normalize API data ───────── */
function normalizeComic(data) {
  const thumbnail = data?.thumbnail
    ? data.thumbnail.startsWith("http")
      ? data.thumbnail
      : `http://localhost:5000${data.thumbnail}`
    : "";

  const imagesFromApi = Array.isArray(data?.images) ? data.images : [];
  const normalizedImages =
    imagesFromApi.length > 0
      ? imagesFromApi.map((img) =>
          img.startsWith("http") ? img : `http://localhost:5000${img}`,
        )
      : thumbnail
        ? [thumbnail]
        : [];

  const formatMap = { "bia-cung": "Bìa cứng", "bia-mem": "Bìa mềm" };

  const categoryData =
    typeof data?.category === "string"
      ? { name: data.category, slug: data.category }
      : data?.category || {};
  const category = {
    name: categoryData?.name || categoryData?.slug || "Chưa có danh mục",
    slug: categoryData?.slug || "",
    _id: categoryData?._id || "",
  };

  return {
    ...data,
    title: data?.title || data?.name || "Không có tên",
    images: normalizedImages,
    category,
    genres: Array.isArray(data?.genres) ? data.genres : [],
    author: data?.author || "Đang cập nhật",
    publisher: data?.publisher || "Đang cập nhật",
    supplier: data?.supplier?.name || "Đang cập nhật",
    pages: data?.pages || 0,
    age: data?.age || "Đang cập nhật",
    language: data?.language || "Đang cập nhật",
    size: data?.size || "Đang cập nhật",
    weight: data?.weight || "Đang cập nhật",
    format: formatMap[data?.format] || data?.format || "Đang cập nhật",
    description: data?.description || "Chưa có mô tả.",
    rating: data?.rating || 0,
    reviewCount: data?.reviewCount || 0,
    stock: data?.stock ?? 0,
    holding: data?.holding ?? 0,
    canSell: Math.max(0, Number(data?.stock ?? 0) - Number(data?.holding ?? 0)),
    price: data?.price || 0,
    oldPrice: data?.oldPrice || null,
  };
}

/* ───────── Page ───────── */
export default function ComicDetail() {
  const { slug } = useParams();
  const { toggleFavorite, isFavorite, favorites } = useFavorites();
  const navigate = useNavigate(); // Khởi tạo để chuyển trang
  const { addToCart } = useCart(); // Lấy hàm thêm vào giỏ

  const [comic, setComic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState("desc");
  const [openAuth, setOpenAuth] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [relatedComics, setRelatedComics] = useState([]);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [recommendedComics, setRecommendedComics] = useState([]);
  const [recommendLoading, setRecommendLoading] = useState(false);
  const [user, setUser] = useState(null);

  /* Toast state */
  const [toast, setToast] = useState({
    message: "",
    type: "success",
    isVisible: false,
  });

  /* Toast helper */
  const showToast = (message, type = "success") => {
    setToast({ message, type, isVisible: true });
  };

  /* Auto hide toast */
  useEffect(() => {
    if (toast.isVisible) {
      const timer = setTimeout(() => {
        setToast((prev) => ({ ...prev, isVisible: false }));
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [toast.isVisible]);

  /* Tính phân bố rating động */
  const ratingDistribution = useMemo(() => {
    if (!reviews.length) return [0, 0, 0, 0, 0];

    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      const rating = Math.round(r.rating || 0);
      if (rating >= 1 && rating <= 5) counts[rating]++;
    });

    const total = reviews.length;
    return [5, 4, 3, 2, 1].map((star) =>
      total > 0 ? Math.round((counts[star] / total) * 100) : 0,
    );
  }, [reviews]);

  const relatedProducts = useMemo(
    () => relatedComics.map(mapApiComicToProduct).slice(0, 10),
    [relatedComics],
  );

  const recommendedProducts = useMemo(
    () => recommendedComics.map(mapApiComicToProduct).slice(0, 10),
    [recommendedComics],
  );

  const comicId = comic?._id || comic?.id;
  const liked = isFavorite(comicId);

  /* Lấy thông tin người dùng đang đăng nhập */
  useEffect(() => {
    let isMounted = true;

    const loadUser = async () => {
      try {
        const res = await getMeApi();
        if (isMounted) setUser(res.data.user || null);
      } catch {
        if (isMounted) setUser(null);
      }
    };

    loadUser();

    const handleAuthChange = () => {
      loadUser();
    };

    window.addEventListener("auth-change", handleAuthChange);
    return () => {
      isMounted = false;
      window.removeEventListener("auth-change", handleAuthChange);
    };
  }, []);

  /* Lấy truyện liên quan khi truyện hiện tại thay đổi */
  useEffect(() => {
    const fetchRelatedComics = async () => {
      if (!comicId) {
        setRelatedComics([]);
        return;
      }

      setRelatedLoading(true);
      try {
        const res = await ComicsAPI.getRelatedComics(comicId);
        const data = Array.isArray(res?.data) ? res.data : [];
        setRelatedComics(data.slice(0, 10));
      } catch (err) {
        console.error("Lỗi lấy truyện liên quan:", err);
        setRelatedComics([]);
      } finally {
        setRelatedLoading(false);
      }
    };

    fetchRelatedComics();
  }, [comicId]);

  /* Lấy gợi ý cho bạn khi slug hoặc user thay đổi */
  useEffect(() => {
    const fetchRecommended = async () => {
      if (!slug || !comicId) {
        setRecommendedComics([]);
        return;
      }

      setRecommendLoading(true);
      try {
        let recommendations = [];

        if (user?._id) {
          try {
            const res = await ComicsAPI.getRecommendedComics(user._id);
            recommendations = Array.isArray(res?.data) ? res.data : [];
          } catch (error) {
            console.error("Lỗi recommendation user:", error);
          }

          if (!recommendations.length) {
            try {
              const fallback = await ComicsAPI.getRelatedComics(comicId);
              recommendations = Array.isArray(fallback?.data)
                ? fallback.data
                : [];
            } catch (error) {
              console.error("Lỗi fallback related recommendation:", error);
            }
          }
        } else {
          try {
            const res = await ComicsAPI.getRelatedComics(comicId);
            recommendations = Array.isArray(res?.data) ? res.data : [];
          } catch (error) {
            console.error("Lỗi recommendation truyện hiện tại:", error);
          }
        }

        if (!recommendations.length) {
          try {
            const popularRes = await ComicsAPI.getBestSellingComics();
            recommendations = Array.isArray(popularRes?.data)
              ? popularRes.data
              : [];
          } catch (error) {
            console.error("Lỗi lấy truyện phổ biến:", error);
          }
        }

        setRecommendedComics(recommendations.slice(0, 10));
      } catch (err) {
        console.error("Lỗi lấy gợi ý:", err);
        setRecommendedComics([]);
      } finally {
        setRecommendLoading(false);
      }
    };

    fetchRecommended();
  }, [slug, user?._id, comicId, favorites]);

  /* Lấy thông tin truyện và cập nhật view*/
  const viewCalled = useRef(null);
  useEffect(() => {
    const fetchComic = async () => {
      try {
        setLoading(true);
        setError("");

        // 1. Lấy chi tiết truyện qua slug
        const res = await ComicsAPI.getComicBySlug(slug);
        const comicData = res.data;

        setComic(normalizeComic(comicData));
        setActiveImg(0);
        setQty(1);

        // 2. Tăng lượt xem (CÓ CHẶN DOUBLE CALL)
        if (comicData._id && viewCalled.current !== slug) {
          // Gán ngay lập tức để chặn các lần gọi sau (do Strict Mode)
          viewCalled.current = slug;

          ComicsAPI.updateView(comicData._id).catch((err) =>
            console.error("Lỗi cập nhật views:", err),
          );
        }
      } catch (err) {
        console.error("Lỗi lấy chi tiết truyện:", err);
        setError("Không tìm thấy truyện hoặc đã có lỗi xảy ra.");
      } finally {
        setLoading(false);
      }
    };

    if (slug) fetchComic();
  }, [slug]);

  const handleLikeClick = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!comicId) return;
      toggleFavorite(comicId);
    },
    [comicId, toggleFavorite],
  );

  /* Fetch reviews */
  useEffect(() => {
    const fetchReviews = async () => {
      if (!comicId) return;
      try {
        const res = await getReviewsApi(comicId);
        const normalizedReviews = (res?.data || []).map((r) => ({
          name:
            r.user?.name ||
            r.user?.fullName ||
            r.user?.username ||
            "Người dùng",
          avatar: r.user?.avatar
            ? r.user.avatar.startsWith("http")
              ? r.user.avatar
              : `http://localhost:5000${r.user.avatar}`
            : null,
          rating: r.rating || 0,
          text: r.comment || r.content || r.review || r.text || "",
          date: r.createdAt
            ? new Date(r.createdAt).toLocaleDateString("vi-VN")
            : "Gần đây",
        }));
        setReviews(normalizedReviews);
      } catch (err) {
        console.error("Lỗi lấy danh sách đánh giá:", err);
        setReviews([]);
      }
    };

    fetchReviews();
  }, [comicId]);

  const handleAddToCart = async () => {
    if (comic.canSell <= 0) {
      showToast("Sản phẩm đã hết hàng", "error");
      return;
    }

    try {
      // Truyền trực tiếp object comic và số lượng qty
      await addToCart(comic, qty);
      setComic((prev) => {
        if (!prev) return prev;

        const newHolding = (prev.holding || 0) + qty;

        return {
          ...prev,
          holding: newHolding,
          canSell: Math.max(0, (prev.stock || 0) - newHolding),
        };
      });
      showToast("Đã thêm sản phẩm vào giỏ hàng!", "success");
    } catch (err) {
      console.error(err);
      showToast("Không thể thêm vào giỏ hàng.", "error");
    }
  };

  // Hàm xử lý Mua ngay — thêm giỏ rồi chuyển thẳng sang checkout
  const handleBuyNow = async () => {
    if (comic.canSell <= 0) {
      showToast("Sản phẩm đã hết hàng", "error");
      return;
    }

    try {
      await addToCart(comic, qty);
      setComic((prev) => {
        if (!prev) return prev;

        const newHolding = (prev.holding || 0) + qty;

        return {
          ...prev,
          holding: newHolding,
          canSell: Math.max(0, (prev.stock || 0) - newHolding),
        };
      });
      navigate("/checkout", {
        state: { buyNowId: comic._id || comic.id },
      });
    } catch (err) {
      console.error(err);
      showToast("Có lỗi xảy ra, vui lòng thử lại.", "error");
    }
  };
  /* Submit review */
  const handleAddReview = async ({ rating, text }) => {
    if (!comicId || !isLoggedIn()) return;

    try {
      await createReviewApi(comicId, { rating, text });

      const reviewRes = await getReviewsApi(comicId);
      const normalizedReviews = (reviewRes?.data || []).map((r) => ({
        name:
          r.user?.name || r.user?.fullName || r.user?.username || "Người dùng",
        avatar: r.user?.avatar
          ? r.user.avatar.startsWith("http")
            ? r.user.avatar
            : `http://localhost:5000${r.user.avatar}`
          : null,
        rating: r.rating || 0,
        text: r.comment || r.content || r.review || r.text || "",
        date: r.createdAt
          ? new Date(r.createdAt).toLocaleDateString("vi-VN")
          : "Gần đây",
      }));
      setReviews(normalizedReviews);

      const comicRes = await ComicsAPI.getComicBySlug(slug);
      setComic(normalizeComic(comicRes.data));

      showToast("Cảm ơn bạn đã gửi nhận xét, nó sẽ được duyệt sớm", "success");
    } catch (err) {
      console.error("Lỗi gửi nhận xét:", err);
      const serverMsg =
        err.response?.data?.message ||
        "Có lỗi khi gửi nhận xét. Vui lòng thử lại sau!";
      showToast(serverMsg, "error");
    }
  };

  const discount = comic?.oldPrice
    ? Math.round((1 - comic.price / comic.oldPrice) * 100)
    : null;
  // Vô hiệu hóa nút thêm và mua hàng khi số lương = 0
  const isOutOfStock = comic?.canSell <= 0;
  const formatVnd = (v) => `${Number(v || 0).toLocaleString("vi-VN")}đ`;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-sm text-gray-500">Đang tải dữ liệu...</div>
      </div>
    );
  }

  if (error || !comic) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 px-6 py-8 max-w-md w-full text-center">
          <p className="text-gray-700 font-semibold mb-2">
            {error || "Không có dữ liệu truyện."}
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center mt-3 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Toast dùng chung */}
      <Toast {...toast} />

      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-gray-400 mb-6">
          <Link to="/" className="hover:text-blue-500 transition-colors">
            Trang chủ
          </Link>
          <ChevronRight size={12} />
          <Link
            to="/categories"
            className="hover:text-blue-500 transition-colors"
          >
            Danh mục
          </Link>
          <ChevronRight size={12} />
          <Link
            to={`/categories/${comic.category?.slug || ""}`}
            className="hover:text-blue-500 transition-colors"
          >
            {comic.category?.name || comic.category?.slug || "Danh mục"}
          </Link>
          <ChevronRight size={12} />
          <span className="text-gray-700 font-medium line-clamp-1">
            {comic.title}
          </span>
        </nav>

        {/* ── Main section ── */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Images */}
            <div className="lg:w-[340px] shrink-0">
              <div className="relative rounded-xl overflow-hidden border border-gray-100 mb-3 bg-gray-50">
                <img
                  src={comic.images?.[activeImg] || comic.images?.[0] || ""}
                  alt={comic.title}
                  className="w-full h-[520px] object-cover"
                />
                {discount !== null && (
                  <span className="absolute top-3 right-3 bg-red-500 text-white text-xs px-2.5 py-1 rounded-full font-bold">
                    -{discount}%
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                {(comic.images || []).map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImg(i)}
                    className={`rounded-lg overflow-hidden border-2 transition w-16 h-20 shrink-0 ${
                      activeImg === i
                        ? "border-blue-500"
                        : "border-transparent hover:border-gray-300"
                    }`}
                  >
                    <img
                      src={img}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0 relative">
              {/* Heart button */}
              <button
                type="button"
                onClick={handleLikeClick}
                className="absolute right-0 top-0 w-9 h-9 flex items-center justify-center rounded-full bg-red-500 shadow transition duration-300 hover:scale-110 active:scale-95"
                aria-label={liked ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
              >
                <Heart
                  size={18}
                  className={`text-white transition-transform duration-300 transform-gpu ${
                    liked ? "fill-white scale-110" : "scale-100"
                  }`}
                />
              </button>

              {/* Badges */}
              <div className="flex flex-wrap gap-2 mb-3 pr-12">
                <span className="bg-blue-50 text-blue-600 text-xs font-semibold px-3 py-1 rounded-full">
                  {comic.category?.name || comic.category?.slug}
                </span>
                {(comic.genres || []).map((g) => (
                  <span
                    key={g._id || g}
                    className="bg-gray-100 text-gray-600 text-xs px-3 py-1 rounded-full"
                  >
                    {g.name || g}
                  </span>
                ))}
              </div>

              {/* Title */}
              <h1 className="text-xl font-bold text-gray-900 leading-snug mb-3">
                {comic.title}
              </h1>

              {/* Rating */}
              <div className="flex items-center gap-3 mb-4">
                <Stars rating={Number(comic.rating || 0)} />

                <span className="text-sm font-semibold text-gray-800">
                  {formatRating(comic.rating)}
                </span>

                <span className="text-sm text-gray-400">
                  ({Number(comic.reviewCount || 0).toLocaleString()} đánh giá)
                </span>
              </div>

              {/* Price */}
              <div className="flex items-end gap-3 mb-5">
                <span className="text-3xl font-bold text-red-600">
                  {formatVnd(comic.price)}
                </span>
                {comic.oldPrice && (
                  <span className="text-lg text-gray-400 line-through mb-0.5">
                    {formatVnd(comic.oldPrice)}
                  </span>
                )}
                {discount !== null && comic.oldPrice && (
                  <span className="bg-red-50 text-red-500 text-sm font-bold px-2.5 py-1 rounded-lg mb-0.5">
                    Tiết kiệm {formatVnd(comic.oldPrice - comic.price)}
                  </span>
                )}
              </div>

              {/* Quick info grid */}
              <div className="grid grid-cols-2 gap-3 mb-6 p-4 bg-gray-50 rounded-xl text-sm">
                <div className="flex items-center gap-2 text-gray-600">
                  <User size={14} className="text-blue-500" />
                  <span className="text-gray-400">Tác giả:</span>
                  <span className="font-medium text-gray-800">
                    {comic.author}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <BookOpen size={14} className="text-blue-500" />
                  <span className="text-gray-400">NXB:</span>
                  <span className="font-medium text-gray-800">
                    {comic.publisher}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <Hash size={14} className="text-blue-500" />
                  <span className="text-gray-400">Số trang:</span>
                  <span className="font-medium text-gray-800">
                    {comic.pages}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <Globe size={14} className="text-blue-500" />
                  <span className="text-gray-400">Ngôn ngữ:</span>
                  <span className="font-medium text-gray-800">
                    {comic.language}
                  </span>
                </div>
              </div>

              {/* Qty */}
              <div className="flex flex-wrap items-center gap-4 mb-6">
                <div className="flex items-center border rounded-xl overflow-hidden">
                  <button
                    onClick={() => setQty((v) => Math.max(1, v - 1))}
                    className="px-3 py-2.5 text-gray-500 hover:bg-gray-50 transition"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="w-12 text-center text-sm font-semibold">
                    {qty}
                  </span>
                  <button
                    onClick={() =>
                      setQty((v) => Math.min(comic.canSell || 1, v + 1))
                    }
                    className="px-3 py-2.5 text-gray-500 hover:bg-gray-50 transition"
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <span className="text-xs">
                  <span className="text-gray-900 font-medium">
                    Có thể mua:{" "}
                  </span>
                  <span className="text-red-500 font-medium">
                    {comic.canSell} cuốn
                  </span>
                </span>
              </div>

              {/* CTA */}
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={handleAddToCart}
                  disabled={isOutOfStock}
                  className={`flex-1 min-w-[160px] flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all duration-200
    ${
      isOutOfStock
        ? "bg-gray-200 text-gray-400 cursor-not-allowed shadow-none"
        : "bg-blue-600 text-white hover:bg-blue-700 active:scale-95 shadow-md hover:shadow-lg"
    }`}
                >
                  <ShoppingCart size={18} />
                  {isOutOfStock ? "Sản phẩm hiện đã hết hàng" : "Thêm vào giỏ"}
                </button>

                <button
                  onClick={handleBuyNow}
                  disabled={isOutOfStock}
                  className={`flex-1 min-w-[160px] flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all duration-200
    ${
      isOutOfStock
        ? "bg-gray-200 text-gray-400 cursor-not-allowed shadow-none"
        : "bg-red-500 text-white hover:bg-red-600 active:scale-95 shadow-md hover:shadow-lg"
    }`}
                >
                  Mua ngay
                </button>
              </div>

              {/* Policies */}
              <div className="grid grid-cols-2 gap-3 mt-6">
                {[
                  {
                    icon: <Truck size={16} />,
                    text: "Miễn phí vận chuyển từ 300k",
                  },
                  {
                    icon: <RotateCcw size={16} />,
                    text: "Đổi trả trong 7 ngày",
                  },
                  { icon: <Package size={16} />, text: "Đóng gói cẩn thận" },
                  { icon: <Shield size={16} />, text: "Hàng chính hãng 100%" },
                ].map(({ icon, text }) => (
                  <div
                    key={text}
                    className="flex items-center gap-2.5 text-xs text-gray-600 bg-gray-50 rounded-lg px-3 py-2.5"
                  >
                    <span className="text-blue-500 shrink-0">{icon}</span>
                    {text}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mb-6 overflow-hidden">
          <div className="flex border-b border-gray-100">
            {[
              { key: "desc", label: "Mô tả" },
              { key: "spec", label: "Thông số" },
              { key: "review", label: "Đánh giá" },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-6 py-4 text-sm font-semibold transition-colors border-b-2 ${
                  activeTab === tab.key
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* Mô tả */}
            {activeTab === "desc" && (
              <div className="prose prose-sm max-w-none text-gray-700 leading-relaxed whitespace-pre-line">
                {comic.description}
              </div>
            )}

            {/* Thông số */}
            {activeTab === "spec" && (
              <div className="max-w-lg">
                <SpecRow
                  icon={<User size={15} />}
                  label="Tác giả"
                  value={comic.author}
                />
                <SpecRow
                  icon={<BookOpen size={15} />}
                  label="Nhà xuất bản"
                  value={comic.publisher}
                />
                <SpecRow
                  icon={<Package size={15} />}
                  label="Nhà cung cấp"
                  value={comic.supplier}
                />
                <SpecRow
                  icon={<Hash size={15} />}
                  label="Số trang"
                  value={`${comic.pages} trang`}
                />
                <SpecRow
                  icon={<Calendar size={15} />}
                  label="Độ tuổi"
                  value={`${comic.age}`}
                />
                <SpecRow
                  icon={<Globe size={15} />}
                  label="Ngôn ngữ"
                  value={comic.language}
                />
                <SpecRow
                  icon={<Maximize2 size={15} />}
                  label="Kích thước"
                  value={comic.size}
                />
                <SpecRow
                  icon={<Weight size={15} />}
                  label="Trọng lượng"
                  value={comic.weight}
                />
                <SpecRow
                  icon={<Layers size={15} />}
                  label="Định dạng bìa"
                  value={comic.format}
                />
              </div>
            )}

            {/* Đánh giá - ĐÃ XỬ LÝ ĐỘNG */}
            {activeTab === "review" && (
              <div>
                {/* Rating summary */}
                <div className="flex items-center gap-6 p-5 bg-gray-50 rounded-xl mb-6">
                  <div className="text-center">
                    <div className="text-5xl font-bold text-gray-900">
                      {formatRating(comic.rating)}
                    </div>

                    <Stars rating={Number(comic.rating || 0)} size={18} />
                    <div className="text-xs text-gray-400 mt-1">
                      {Number(comic.reviewCount || 0).toLocaleString()} đánh giá
                    </div>
                  </div>
                  <div className="flex-1">
                    {[5, 4, 3, 2, 1].map((s, index) => {
                      const pct = ratingDistribution[index];
                      return (
                        <div key={s} className="flex items-center gap-2 mb-1.5">
                          <span className="text-xs text-gray-500 w-3">{s}</span>
                          <Star
                            size={11}
                            className="fill-yellow-400 text-yellow-400 shrink-0"
                          />
                          <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-yellow-400 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs text-gray-400 w-8">
                            {pct}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Form đánh giá */}
                {isLoggedIn() ? (
                  <ReviewForm onSubmit={handleAddReview} />
                ) : (
                  <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-xl text-sm text-yellow-700 flex items-center justify-between gap-3">
                    <span>Chỉ thành viên mới có thể viết nhận xét.</span>
                    <button
                      type="button"
                      onClick={() => setOpenAuth(true)}
                      className="shrink-0 font-semibold underline hover:text-yellow-900 transition"
                    >
                      Đăng nhập
                    </button>
                  </div>
                )}

                {/* Danh sách review */}
                {reviews.length === 0 ? (
                  <div className="text-center py-8 text-gray-400 text-sm">
                    Chưa có đánh giá nào. Hãy là người đầu tiên chia sẻ!
                  </div>
                ) : (
                  reviews.map((r, i) => (
                    <div
                      key={i}
                      className="border-b border-gray-100 pb-5 mb-5 last:border-0 last:mb-0"
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-full overflow-hidden shrink-0">
                          {r.avatar ? (
                            <img
                              src={r.avatar}
                              alt={r.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-sm">
                              {r.name[0]}
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-gray-800">
                            {r.name}
                          </div>
                          <div className="flex items-center gap-2">
                            <Stars rating={r.rating} size={12} />
                            <span className="text-xs text-gray-400">
                              {r.date}
                            </span>
                          </div>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 leading-relaxed">
                        {r.text}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Related products */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="text-base font-bold text-gray-900 mb-2">
            Truyện liên quan
          </h2>
          <div className="text-sm text-gray-500 mb-4">
            Các truyện cùng danh mục hoặc thể loại với truyện bạn đang xem.
          </div>

          {relatedLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {Array.from({ length: 10 }).map((_, index) => (
                <div
                  key={index}
                  className="h-[420px] rounded-2xl border border-gray-200 bg-gray-100 animate-pulse"
                />
              ))}
            </div>
          ) : relatedProducts.length === 0 ? (
            <div className="text-center py-16 text-gray-400 text-sm rounded-2xl border border-dashed border-gray-200">
              Không có truyện liên quan
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {relatedProducts.map((product) => (
                <Link
                  key={product.id}
                  to={`/comic/${product.slug || product.id}`}
                  className="block"
                >
                  <ProductCard product={product} />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recommended section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="mb-5">
            <h2 className="text-base font-bold text-gray-900">
              Gợi ý dành cho bạn
            </h2>
            <p className="text-sm text-gray-500">
              Các truyện được đề xuất dựa trên hành vi và sở thích của bạn
            </p>
          </div>

          {recommendLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {Array.from({ length: 10 }).map((_, index) => (
                <div
                  key={index}
                  className="h-[420px] rounded-2xl border border-gray-200 bg-gray-100 animate-pulse"
                />
              ))}
            </div>
          ) : recommendedProducts.length === 0 ? (
            <div className="text-center py-16 text-gray-400 text-sm rounded-2xl border border-dashed border-gray-200">
              Hiện chưa có gợi ý phù hợp
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {recommendedProducts.map((product) => (
                <Link
                  key={product.id}
                  to={`/comic/${product.slug || product.id}`}
                  className="block"
                >
                  <ProductCard product={product} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Auth popup */}
      <AuthPopup isOpen={openAuth} onClose={() => setOpenAuth(false)} />
      {/* Animation cho Toast */}
      <style>{`
        @keyframes slide-in-right {
          from {
            transform: translateX(400px);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .animate-slide-in-right {
          animation: slide-in-right 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
}
