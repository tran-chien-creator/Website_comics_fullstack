import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import {
  getFavoritesApi,
  toggleFavoriteApi,
  mergeFavoritesApi,
} from "../apis/favoriteApi";
import { getLocalFavorites, toggleLocalFavorite } from "../utils/favoriteLocal";

const FavoritesContext = createContext();
// eslint-disable-next-line react-refresh/only-export-components
export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (!context)
    throw new Error("useFavorites must be used within FavoritesProvider");
  return context;
};

export const FavoritesProvider = ({ children, isLoggedIn }) => {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);

  /**
   * 1. Hàm Merge Favorites (Đồng bộ local lên server)
   * Được gọi thủ công từ AuthPopup hoặc tự động trong useEffect
   */
  const mergeFavorites = useCallback(async (localIds) => {
    if (!localIds || localIds.length === 0) return;

    try {
      // Gọi API gửi mảng ID lên server
      await mergeFavoritesApi(localIds);

      // Sau khi merge thành công, xóa local storage
      localStorage.removeItem("favorites");

      // Lấy lại danh sách chính thức từ server để đồng bộ UI
      const res = await getFavoritesApi();
      const ids = res.data.map((f) => String(f.comicId || f.id));
      setFavorites(ids);

      console.log("Đã đồng bộ yêu thích thành công!");
    } catch (err) {
      console.error("Lỗi khi đồng bộ yêu thích:", err);
      throw err; // Ném lỗi để AuthPopup xử lý nếu cần
    }
  }, []);

  /**
   * 2. Tự động Load dữ liệu khi thay đổi trạng thái đăng nhập
   */
  useEffect(() => {
    const initFavorites = async () => {
      setLoading(true);
      try {
        if (isLoggedIn) {
          const localFavs = getLocalFavorites();

          if (localFavs && localFavs.length > 0) {
            // Nếu có data local -> Merge lên server
            await mergeFavorites(localFavs);
          } else {
            // Không có data local -> Chỉ lấy từ DB
            const res = await getFavoritesApi();
            const ids = res.data.map((f) => String(f.comicId || f.id));
            setFavorites(ids);
          }
        } else {
          // Chưa login -> Load từ local và ép kiểu String
          const localData = getLocalFavorites();
          setFavorites(localData.map(String));
        }
      } catch (err) {
        console.error("Lỗi khởi tạo danh sách yêu thích:", err);
      } finally {
        setLoading(false);
      }
    };

    initFavorites();
  }, [isLoggedIn, mergeFavorites]);

  /**
   * 3. Hàm Toggle Favorite
   * Đảm bảo tính Unique bằng cách ép kiểu String và lọc trùng
   */
  const toggleFavorite = useCallback(
    async (rawId) => {
      if (!rawId) return;

      const comicId = String(rawId); // Luôn làm việc với String

      if (!isLoggedIn) {
        // Xử lý Local (Guest)
        const updated = toggleLocalFavorite(comicId);
        setFavorites([...new Set(updated.map(String))]);
        return;
      }

      // Xử lý Server (Logged in) - Optimistic Update
      try {
        setFavorites((prev) => {
          const stringPrev = prev.map(String);
          if (stringPrev.includes(comicId)) {
            return stringPrev.filter((id) => id !== comicId);
          } else {
            return [...new Set([...stringPrev, comicId])];
          }
        });

        await toggleFavoriteApi(comicId);
      } catch (err) {
        console.error("Lỗi khi toggle favorite:", err);
        // Có thể bổ sung logic rollback state ở đây nếu API lỗi
      }
    },
    [isLoggedIn],
  );

  /**
   * 4. Kiểm tra trạng thái yêu thích
   */
  const isFavorite = useCallback(
    (rawId) => {
      if (!rawId) return false;
      const targetId = String(rawId);
      // Sử dụng .some để so sánh chính xác từng phần tử
      return favorites.some((id) => String(id) === targetId);
    },
    [favorites],
  );

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        toggleFavorite,
        isFavorite,
        loading,
        mergeFavorites, // Đã được thêm vào để AuthPopup có thể gọi
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
};
