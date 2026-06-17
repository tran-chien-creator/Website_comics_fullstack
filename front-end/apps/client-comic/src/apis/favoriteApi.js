import axios from "./AxiosClient";

export const toggleFavoriteApi = (comicId) => {
  return axios.post("/api/favorites/toggle", { comicId });
};

export const getFavoritesApi = () => {
  return axios.get("/api/favorites");
};

export const mergeFavoritesApi = (comicIds) => {
  return axios.post("/api/favorites/merge", { comicIds });
};

export const getComicsByIdsApi = (ids) => {
  return axios.post("/api/favorites/by-ids", { ids });
};
