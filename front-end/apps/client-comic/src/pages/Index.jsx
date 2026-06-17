import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

import banner1 from "../assets/image/banner_1.png";
import banner2 from "../assets/image/banner_2.png";
import banner3 from "../assets/image/banner_3.png";
import ProductCard from "../components/ProductCard";
import ComicsAPI from "../apis/content-comics-api/ComicsApi";
import { getMeApi } from "../apis/authApi";
import { useFavorites } from "../contexts/FavoritesContext";

const BANNERS = [
  { id: 1, image: banner3, title: "Banner 1" },
  { id: 2, image: banner2, title: "Banner 2" },
  { id: 3, image: banner1, title: "Banner 3" },
  { id: 4, image: banner3, title: "Banner 4" },
];

const bannerHeightClass =
  "h-[200px] sm:h-[250px] md:h-[320px] lg:h-[420px] xl:h-[520px] 2xl:h-[600px]";

const navBtnClass =
  "absolute top-1/2 -translate-y-1/2 z-20 bg-white/60 hover:bg-white p-3 rounded-full shadow transition";

/** Xáo trộn mảng — thứ tự khác mỗi lần tải trang */
const shuffleArray = (items = []) => {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

/* ===================== COMPONENT ===================== */

function ProductSection({ title, products, linkUrl }) {
  return (
    <div className="mb-16">
      {/* HEADER */}
      <div className="flex flex-col items-center text-center mb-8">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 relative inline-block">
          {title}
          <span className="block h-1 w-16 bg-red-500 mx-auto mt-2 rounded-full" />
        </h2>
      </div>

      {/* PRODUCTS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
        {products.map((product) => (
          <Link to={`/comic/${product.slug}`} key={product.id}>
            <ProductCard product={product} />
          </Link>
        ))}
      </div>

      {/* VIEW MORE */}
      <div className="mt-8 flex justify-center">
        <Link
          to={linkUrl}
          className="px-6 py-2 border border-red-500 text-red-500 rounded-full text-sm font-semibold hover:bg-red-500 hover:text-white transition"
        >
          Xem thêm →
        </Link>
      </div>
    </div>
  );
}

function BannerCarousel({ currentSlide, onPrev, onNext, onGoToSlide }) {
  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl shadow ${bannerHeightClass}`}
    >
      {BANNERS.map((banner, index) => (
        <div
          key={banner.id}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            index === currentSlide ? "opacity-100" : "opacity-0"
          }`}
        >
          <img
            src={banner.image}
            alt={banner.title}
            className="w-full h-full object-cover"
          />
        </div>
      ))}

      <button onClick={onPrev} className={`${navBtnClass} left-3`}>
        <ChevronLeft size={20} />
      </button>

      <button onClick={onNext} className={`${navBtnClass} right-3`}>
        <ChevronRight size={20} />
      </button>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
        {BANNERS.map((_, index) => (
          <button
            key={index}
            onClick={() => onGoToSlide(index)}
            className={`h-2 rounded-full transition-all ${
              index === currentSlide ? "bg-white w-6" : "bg-white/50 w-2"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

/* ===================== PAGE ===================== */

export default function Index() {
  const { favorites } = useFavorites();
  const [currentSlide, setCurrentSlide] = useState(0);

  const [newComics, setNewComics] = useState([]);
  const [vietNamComics, setVietNamComics] = useState([]);
  const [colorComics, setColorComics] = useState([]);
  const [recommendedComics, setRecommendedComics] = useState([]);
  const [bestSellingComics, setBestSellingComics] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch basic comics data
        const [newRes, vnRes, colorRes] = await Promise.all([
          ComicsAPI.getNewComics(),
          ComicsAPI.getVietNamComics(),
          ComicsAPI.getColorComics(),
        ]);

        setNewComics(shuffleArray(newRes.data));
        setVietNamComics(shuffleArray(vnRes.data));
        setColorComics(shuffleArray(colorRes.data));

        // Check user authentication
        let currentUser = null;

        try {
          const userRes = await getMeApi();
          currentUser = userRes.data.user;

          // (optional) could check user orders here if needed
        } catch (authError) {
          // User not logged in or error
          console.log("User not authenticated:", authError);
        }

        // Fetch additional data based on user status
        if (currentUser) {
          // First, fetch best selling and set as initial recommended (placeholder)
          const bestRes = await ComicsAPI.getBestSellingComics();
          setBestSellingComics(shuffleArray(bestRes.data));
          setRecommendedComics(shuffleArray(bestRes.data));

          try {
            const recRes = await ComicsAPI.getRecommendedComics(
              currentUser._id,
            );
            setRecommendedComics(shuffleArray(recRes.data));
          } catch (error) {
            console.error(
              "Failed to fetch personalized recommendations:",
              error,
            );
            // Keep the placeholder (best selling)
          }
        } else {
          const bestRes = await ComicsAPI.getBestSellingComics();
          const shuffledBest = shuffleArray(bestRes.data);
          setBestSellingComics(shuffledBest);
          setRecommendedComics(shuffledBest);
        }
      } catch (error) {
        console.log("Lỗi fetch API:", error);
      }
    };

    fetchData();
  }, [favorites]);

  const mapComicToProduct = (comic) => ({
    id: comic._id || comic.comicId,
    slug: comic.slug || comic._id || comic.comicId,
    title: comic.name || comic.title,
    author: comic.author || "Đang cập nhật",
    price: comic.price || 0,
    oldPrice: null,
    image: comic.thumbnail
      ? `http://localhost:5000${comic.thumbnail}`
      : comic.image
        ? `http://localhost:5000${comic.image}`
        : "",
    isNew: false,
  });

  const sectionProducts = [
    // Gợi ý cho bạn (hiển thị cả người chưa đăng nhập)
    {
      title: "Gợi ý cho bạn",
      linkUrl: "/goi-y",
      products: recommendedComics.map(mapComicToProduct).slice(0, 10),
    },
    // Always show best selling
    {
      title: "Truyện bán chạy",
      linkUrl: "/ban-chay",
      products: bestSellingComics.map(mapComicToProduct).slice(0, 10),
    },
    {
      title: "Truyện Mới Cập Nhật",
      linkUrl: "/truyen-moi",
      products: newComics.map(mapComicToProduct).slice(0, 10),
    },
    {
      title: "Truyện Tranh Việt Nam",
      linkUrl: "/truyen-viet-nam",
      products: vietNamComics.map(mapComicToProduct).slice(0, 10),
    },
    {
      title: "Truyện Màu Đặc Sắc",
      linkUrl: "/truyen-mau",
      products: colorComics.map(mapComicToProduct).slice(0, 10),
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % BANNERS.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const goNext = () => setCurrentSlide((prev) => (prev + 1) % BANNERS.length);
  const goPrev = () =>
    setCurrentSlide((prev) => (prev === 0 ? BANNERS.length - 1 : prev - 1));

  return (
    <div className="min-h-screen bg-white">
      <BannerCarousel
        currentSlide={currentSlide}
        onPrev={goPrev}
        onNext={goNext}
        onGoToSlide={setCurrentSlide}
      />

      <div className="max-w-7xl mx-auto px-4 py-12">
        {sectionProducts.map((section) => (
          <ProductSection
            key={section.title}
            title={section.title}
            products={section.products}
            linkUrl={section.linkUrl}
          />
        ))}
      </div>
    </div>
  );
}
