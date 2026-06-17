// ================= FAVORITES PAGE =================
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ProductCard from "../../components/ProductCard.jsx";
import { useFavorites } from "../../contexts/FavoritesContext";
import { getComicsByIdsApi } from "../../apis/favoriteApi.js";
import banner from "../../assets/image/banner_1.png";
import { BreadcrumbBanner } from "../../components/ClientBreadcrumb.jsx";

function ProductSection({ title, products }) {
  return (
    <div className="mb-16">
      <div className="flex flex-col items-center text-center mb-8">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 relative inline-block">
          {title}
          <span className="block h-1 w-16 bg-red-500 mx-auto mt-2 rounded-full" />
        </h2>
      </div>

      {products.length === 0 ? (
        <div className="text-center text-gray-500 py-10">
          Bạn chưa có truyện yêu thích nào ❤️
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
          {products.map((product) => (
            <Link to={`/comic/${product.slug}`} key={product.id}>
              <ProductCard product={product} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function FavoritesPage() {
  const { favorites } = useFavorites();
  const [comics, setComics] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchFavorites = async () => {
      if (!favorites || favorites.length === 0) {
        setComics([]);
        return;
      }

      setLoading(true);
      try {
        const res = await getComicsByIdsApi(favorites);
        setComics(res.data);
      } catch (err) {
        console.log("Lỗi fetch favorites:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, [favorites]);

  const mapComicToProduct = (comic) => ({
    id: comic._id,
    slug: comic.slug || comic._id,
    title: comic.name,
    author: comic.author || "Đang cập nhật",
    price: comic.price || 0,
    oldPrice: null,
    image: comic.thumbnail
      ? comic.thumbnail.startsWith("http")
        ? comic.thumbnail
        : `http://localhost:5000${comic.thumbnail}`
      : "/placeholder.png",
    isNew: false,
  });

  return (
    <div className=" bg-white">
      {/* Breadcrumb Banner */}
      <BreadcrumbBanner title="Truyện Yêu Thích" background={banner} />

      <div className="max-w-7xl mx-auto px-4 pt-10 pb-0">
        {loading ? (
          <div className="text-center py-10">Đang tải...</div>
        ) : (
          <ProductSection
            title="Danh sách yêu thích"
            products={comics.map(mapComicToProduct)}
          />
        )}
      </div>
    </div>
  );
}
