import AxiosClient from "../../../../admin-comic/src/api/AxiosAdmin";

const ComicsAPI = {
  // Lấy truyện thuộc danh mục Việt Nam
  getVietNamComics() {
    return AxiosClient.get("/content-comics/comics/viet-nam");
  },

  // Lấy truyện mới thêm
  getNewComics() {
    return AxiosClient.get("/content-comics/comics/new");
  },

  // Lấy truyện màu
  getColorComics() {
    return AxiosClient.get("/content-comics/comics/color");
  },

  // Tìm kiếm truyện
  searchComics(keyword) {
    return AxiosClient.get("/content-comics/comics/search", {
      params: { keyword },
    });
  },

  //Chi tiết truyện lấy theo slug
  getComicBySlug: (slug) => {
    return AxiosClient.get(`/content-comics/comics/slug/${slug}`);
  },
  // Cập nhật view truyện
  updateView: (id) => {
    return AxiosClient.patch(`/content-comics/comics/update-views/${id}`);
  },

  // Lấy truyện bán chạy / phổ biến
  getBestSellingComics() {
    return AxiosClient.get("/api/recommend/trending");
  },

  // Lấy truyện gợi ý cho user
  getRecommendedComics(userId) {
    return AxiosClient.get(`/api/recommend/user/${userId}`);
  },

  // Lấy truyện liên quan theo comicId
  getRelatedComics(comicId) {
    return AxiosClient.get(`/api/recommend/related/${comicId}`);
  },
};

export default ComicsAPI;
