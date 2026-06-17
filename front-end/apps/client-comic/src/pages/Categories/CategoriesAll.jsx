import { useState, useCallback, useMemo, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { SlidersHorizontal, X, ChevronDown } from "lucide-react";
import ProductCard from "../../components/ProductCard";
import ClientPagination from "../../components/ClientPagination";
import ComicsAPI from "../../../../admin-comic/src/api/content-comics-api/ComicsAPI";
import GenreAPI from "../../../../admin-comic/src/api/content-comics-api/GenresAPI";
import { mapComicToProduct, toSlug } from "../../utils/comicProduct";

/* ───────── Config ───────── */

const PRICE_RANGES = [
  { value: "all", label: "Tất cả mức giá" },
  { value: "0-40", label: "Dưới 40.000đ" },
  { value: "40-60", label: "40.000đ – 60.000đ" },
  { value: "60-100", label: "60.000đ – 100.000đ" },
  { value: "100+", label: "Trên 100.000đ" },
];

const SORT_OPTIONS = [
  { value: "default", label: "Mặc định" },
  { value: "az", label: "A → Z" },
  { value: "za", label: "Z → A" },
  { value: "price-hi", label: "Giá từ cao đến thấp" },
  { value: "price-lo", label: "Giá từ thấp đến cao" },
];

// 5 hàng × 4 cột
const ITEMS_PER_PAGE = 20;

/* ───────── FilterCard — khối riêng biệt ───────── */

function FilterCard({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Tiêu đề nền xanh */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 bg-blue-600 text-white"
      >
        <span className="text-sm font-semibold tracking-wide">{title}</span>
        <ChevronDown
          size={15}
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && <div className="p-4">{children}</div>}
    </div>
  );
}

/* ───────── Sidebar ───────── */

function Sidebar({
  categoryOptions,
  genreOptions,
  genres,
  setGenres,
  priceRange,
  setPriceRange,
  sort,
  setSort,
  activeFilters,
  resetAll,
  setPage,
  scrollToTop,
  slug,
}) {
  const toggleGenre = (val) => {
    setGenres((prev) =>
      prev.includes(val) ? prev.filter((g) => g !== val) : [...prev, val],
    );
    setPage(1);
    scrollToTop();
  };

  return (
    <div className="space-y-3">
      {/* Reset */}
      {activeFilters > 0 && (
        <button
          type="button"
          onClick={resetAll}
          className="w-full flex items-center justify-center gap-1.5 text-xs text-red-500 hover:text-red-700 font-medium py-2 rounded-lg border border-red-200 bg-red-50 transition"
        >
          <X size={12} /> Xoá tất cả bộ lọc ({activeFilters})
        </button>
      )}

      {/* Danh mục */}
      <FilterCard title="Danh mục">
        <ul className="space-y-1">
          {categoryOptions.map((cat) => (
            <li key={cat.value}>
              <Link
                to={
                  cat.value === "all"
                    ? "/categories"
                    : `/categories/${cat.value}`
                }
                onClick={() => {
                  setPage(1);
                  scrollToTop();
                }}
                className={`block w-full text-left text-sm px-3 py-2 rounded-lg transition-colors ${
                  (cat.value === "all" && !slug) || slug === cat.value
                    ? "bg-blue-50 text-blue-600 font-semibold"
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                {cat.label}
              </Link>
            </li>
          ))}
        </ul>
      </FilterCard>

      {/* Thể loại */}
      <FilterCard title="Thể loại">
        <div className="flex flex-wrap gap-2">
          {genreOptions.map((g) => (
            <button
              key={g.value}
              type="button"
              onClick={() => toggleGenre(g.value)}
              className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                genres.includes(g.value)
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-600 border-gray-300 hover:border-blue-400"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
        {genres.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setGenres([]);
              setPage(1);
              scrollToTop();
            }}
            className="mt-3 text-xs text-gray-400 hover:text-red-500 transition-colors"
          >
            Bỏ chọn tất cả
          </button>
        )}
      </FilterCard>

      {/* Khoảng giá */}
      <FilterCard title="Khoảng giá">
        <ul className="space-y-2">
          {PRICE_RANGES.map((r) => (
            <li key={r.value}>
              <label className="flex items-center gap-2.5 cursor-pointer group">
                <input
                  type="radio"
                  name="price"
                  value={r.value}
                  checked={priceRange === r.value}
                  onChange={() => {
                    setPriceRange(r.value);
                    setPage(1);
                    scrollToTop();
                  }}
                  className="accent-blue-600"
                />
                <span
                  className={`text-sm transition-colors ${
                    priceRange === r.value
                      ? "text-blue-600 font-semibold"
                      : "text-gray-600 group-hover:text-gray-800"
                  }`}
                >
                  {r.label}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </FilterCard>

      {/* Sắp xếp */}
      <FilterCard title="Sắp xếp">
        <ul className="space-y-2">
          {SORT_OPTIONS.map((s) => (
            <li key={s.value}>
              <label className="flex items-center gap-2.5 cursor-pointer group">
                <input
                  type="radio"
                  name="sort"
                  value={s.value}
                  checked={sort === s.value}
                  onChange={() => {
                    setSort(s.value);
                    setPage(1);
                    scrollToTop();
                  }}
                  className="accent-blue-600"
                />
                <span
                  className={`text-sm transition-colors ${
                    sort === s.value
                      ? "text-blue-600 font-semibold"
                      : "text-gray-600 group-hover:text-gray-800"
                  }`}
                >
                  {s.label}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </FilterCard>
    </div>
  );
}

/* ───────── Page ───────── */

export default function CategoriesPage() {
  const [products, setProducts] = useState([]);
  const { slug } = useParams();
  const [genreOptions, setGenreOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const [category, setCategory] = useState("all");
  const [genres, setGenres] = useState([]);
  const [priceRange, setPriceRange] = useState("all");
  const [sort, setSort] = useState("default");
  const [page, setPage] = useState(1);
  const [mobileOpen, setMobileOpen] = useState(false);

  //Load danh mục theo slug
  useEffect(() => {
    if (slug) {
      setCategory(slug);
    } else {
      setCategory("all");
    }
    setGenres([]);
    setPriceRange("all");
    setSort("default");
    setPage(1);
  }, [slug]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        const [comicsRes, genresRes] = await Promise.all([
          ComicsAPI.getAll(),
          GenreAPI.getAll(),
        ]);

        const comics = Array.isArray(comicsRes?.data) ? comicsRes.data : [];
        const genres = Array.isArray(genresRes?.data) ? genresRes.data : [];

        setProducts(comics.map(mapComicToProduct));
        setGenreOptions(
          genres.map((g) => ({
            value: g.slug || toSlug(g.name),
            label: g.name,
          })),
        );
      } catch (error) {
        setErrorMessage(
          error?.response?.data?.message || "Không tải được dữ liệu truyện.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const categoryOptions = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      if (p.category && !map.has(p.category)) {
        map.set(toSlug(p.categoryName), p.categoryName);
      }
    });

    return [
      { value: "all", label: "Tất cả truyện" },
      ...Array.from(map.entries()).map(([value, label]) => ({ value, label })),
    ];
  }, [products]);

  const filtered = useMemo(() => {
    let list = [...products];

    if (category !== "all")
      list = list.filter((p) => toSlug(p.categoryName) === category);
    if (genres.length > 0)
      list = list.filter((p) => genres.every((g) => p.genres.includes(g)));

    if (priceRange !== "all") {
      if (priceRange === "100+") {
        list = list.filter((p) => p.price >= 100000);
      } else {
        const [lo, hi] = priceRange.split("-").map(Number);
        list = list.filter((p) => p.price >= lo * 1000 && p.price <= hi * 1000);
      }
    }

    if (sort === "az") list.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "za") list.sort((a, b) => b.title.localeCompare(a.title));
    if (sort === "price-hi") list.sort((a, b) => b.price - a.price);
    if (sort === "price-lo") list.sort((a, b) => a.price - b.price);

    return list;
  }, [products, category, genres, priceRange, sort]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const currentItems = filtered.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE,
  );

  const activeFilters = genres.length + (priceRange !== "all" ? 1 : 0);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const resetAll = useCallback(() => {
    setGenres([]);
    setPriceRange("all");
    setSort("default");
    setPage(1);
    scrollToTop();
  }, [scrollToTop]);

  useEffect(() => {
    if (page > totalPages && totalPages > 0) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const sidebarProps = {
    categoryOptions,
    genreOptions,
    category,
    setCategory,
    genres,
    setGenres,
    priceRange,
    setPriceRange,
    sort,
    setSort,
    activeFilters,
    resetAll,
    setPage,
    scrollToTop,
    slug,
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Breadcrumb */}
        <nav className="text-xs text-gray-400 mb-6 flex items-center gap-1.5">
          <a href="/" className="hover:text-blue-500 transition-colors">
            Trang chủ
          </a>
          <span>/</span>
          <span className="text-gray-700 font-medium">Danh mục</span>
        </nav>

        <div className="flex gap-6">
          {/* ── Desktop Sidebar ── */}
          <div className="hidden lg:block w-64 shrink-0">
            <div className="sticky top-24">
              <Sidebar {...sidebarProps} />
            </div>
          </div>

          {/* ── Content ── */}
          <div className="flex-1 min-w-0">
            {/* Top bar */}
            <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
              <div className="flex items-center gap-3">
                {/* Mobile filter button */}
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="lg:hidden flex items-center gap-2 bg-white border rounded-lg px-3 py-2 text-sm font-medium shadow-sm"
                >
                  <SlidersHorizontal size={15} />
                  Bộ lọc
                  {activeFilters > 0 && (
                    <span className="bg-blue-600 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                      {activeFilters}
                    </span>
                  )}
                </button>

                <p className="text-sm text-gray-500">
                  {loading ? (
                    "Đang tải..."
                  ) : (
                    <>
                      <span className="font-semibold text-gray-800">
                        {filtered.length}
                      </span>{" "}
                      truyện
                    </>
                  )}
                </p>
              </div>

              {/* Active genre tags */}
              {genres.length > 0 && (
                <div className="hidden sm:flex items-center gap-1.5 flex-wrap">
                  {genres.map((g) => {
                    const found = genreOptions.find((x) => x.value === g);
                    return (
                      <span
                        key={g}
                        className="flex items-center gap-1 bg-blue-50 text-blue-700 text-xs px-2.5 py-1 rounded-full border border-blue-200"
                      >
                        {found?.label}
                        <button
                          type="button"
                          onClick={() => {
                            setGenres((prev) => prev.filter((x) => x !== g));
                            setPage(1);
                            scrollToTop();
                          }}
                          className="hover:text-red-500 transition"
                        >
                          <X size={11} />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Grid — 4 cột trên desktop */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-24 text-gray-400">
                <p className="text-lg font-medium">
                  Đang tải dữ liệu truyện...
                </p>
              </div>
            ) : errorMessage ? (
              <div className="flex flex-col items-center justify-center py-24 text-red-500">
                <p className="text-lg font-medium">{errorMessage}</p>
              </div>
            ) : currentItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-gray-400">
                <p className="text-lg font-medium">Không có sản phẩm phù hợp</p>
                <button
                  type="button"
                  onClick={resetAll}
                  className="mt-3 text-sm text-blue-600 hover:underline"
                >
                  Xoá bộ lọc
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {currentItems.map((product) => (
                  <Link to={`/comic/${product.slug}`} key={product.id}>
                    <ProductCard product={product} />
                  </Link>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <ClientPagination
                totalPages={totalPages}
                currentPage={page}
                onPageChange={(p) => {
                  setPage(p);
                  scrollToTop();
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* ── Mobile filter drawer ── */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute right-0 top-0 bottom-0 w-80 bg-gray-50 shadow-xl overflow-y-auto p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-gray-900">Bộ lọc</h2>
              <button type="button" onClick={() => setMobileOpen(false)}>
                <X size={20} className="text-gray-500" />
              </button>
            </div>

            <Sidebar {...sidebarProps} />

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm font-medium"
            >
              Xem {filtered.length} sản phẩm
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
