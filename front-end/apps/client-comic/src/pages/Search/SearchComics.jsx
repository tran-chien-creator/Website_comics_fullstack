import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import ProductCard from "../../components/ProductCard";
import ComicsAPI from "../../apis/content-comics-api/ComicsApi";
import { mapComicToProduct } from "../../utils/comicProduct";

export default function SearchComics() {
  const [searchParams] = useSearchParams();
  const keyword = (searchParams.get("q") || "").trim();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  /* ================= FETCH API ================= */
  useEffect(() => {
    if (!keyword) {
      setProducts([]);
      return;
    }

    let cancelled = false;

    const fetchData = async () => {
      setLoading(true);
      setErrorMessage("");

      try {
        const res = await ComicsAPI.searchComics(keyword);
        const list = Array.isArray(res?.data) ? res.data : [];

        if (!cancelled) {
          setProducts(list.map(mapComicToProduct));
        }
      } catch (error) {
        if (!cancelled) {
          setProducts([]);
          setErrorMessage(
            error?.response?.data?.message ||
              "Không tải được kết quả tìm kiếm.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [keyword]);

  /* ================= UI ================= */
  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Breadcrumb */}
        <nav className="mb-6 flex items-center gap-1.5 text-xs text-gray-400">
          <Link to="/" className="hover:text-blue-500">
            Trang chủ
          </Link>
          <span>/</span>
          <span className="font-medium text-gray-700">Tìm kiếm</span>
        </nav>

        {/* Title */}
        <h1 className="mb-6 text-2xl font-bold text-gray-800">
          {keyword ? `Kết quả cho "${keyword}"` : "Tìm kiếm truyện"}
        </h1>

        {/* Chưa nhập */}
        {!keyword && (
          <p className="text-sm text-gray-500">Nhập từ khóa để tìm truyện.</p>
        )}

        {/* Loading */}
        {keyword && loading && (
          <p className="text-center text-gray-500">Đang tìm...</p>
        )}

        {/* Error */}
        {keyword && !loading && errorMessage && (
          <p className="text-center text-red-500">{errorMessage}</p>
        )}

        {/* Không có kết quả */}
        {keyword && !loading && !errorMessage && products.length === 0 && (
          <p className="text-center text-gray-500">
            Không tìm thấy truyện phù hợp với "{keyword}"
          </p>
        )}

        {/* Có kết quả */}
        {keyword && !loading && !errorMessage && products.length > 0 && (
          <>
            <p className="mb-4 text-sm text-gray-600">
              Tìm thấy{" "}
              <span className="font-semibold text-gray-900">
                {products.length}
              </span>{" "}
              kết quả
            </p>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {products.map((product) => (
                <Link to={`/comic/${product.slug}`} key={product.id}>
                  <ProductCard product={product} />
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
