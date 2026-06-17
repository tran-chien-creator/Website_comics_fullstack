import { Heart } from "lucide-react";
import { useCallback } from "react";
import { useFavorites } from "../contexts/FavoritesContext";

const formatVnd = (value) => `${value.toLocaleString("vi-VN")}đ`;

function getDiscountPercent({ price, oldPrice }) {
  if (!oldPrice) return null;
  return Math.round((1 - price / oldPrice) * 100);
}

const ProductCard = ({ product }) => {
  const { toggleFavorite, isFavorite } = useFavorites();

  const comicId = product._id || product.id;

  const liked = isFavorite(comicId);

  const handleLikeClick = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();

      if (!comicId) {
        console.error("Lỗi: Không tìm thấy ID của truyện!");
        return;
      }

      toggleFavorite(comicId);
    },
    [comicId, toggleFavorite],
  );

  const discount = getDiscountPercent(product);

  return (
    <div className="group bg-white rounded-lg border overflow-hidden shadow-sm hover:shadow-md transition duration-300 cursor-pointer">
      <div className="relative overflow-hidden">
        <img
          src={product.image}
          alt={product.title}
          className="w-full h-[340px] object-fill"
        />

        <button
          type="button"
          onClick={handleLikeClick}
          className="absolute top-2 left-2 w-9 h-9 flex items-center justify-center 
                     rounded-full bg-red-500 shadow 
                     opacity-0 group-hover:opacity-100 
                     transition duration-300 ease-out"
        >
          <Heart
            size={18}
            className={`transition-transform duration-300 text-white transform-gpu 
              ${liked ? "fill-white scale-110" : "scale-90 group-hover:scale-100"}`}
          />
        </button>

        {discount && (
          <span className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full font-semibold">
            -{discount}%
          </span>
        )}
      </div>

      <div className="p-3">
        <h3 className="text-sm font-medium text-gray-800 line-clamp-2 mb-2">
          {product.title}
        </h3>

        <div className="flex items-center justify-between">
          <span className="text-red-600 font-semibold">
            {formatVnd(product.price)}
          </span>

          {product.oldPrice != null && (
            <span className="text-gray-400 text-sm line-through">
              {formatVnd(product.oldPrice)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
