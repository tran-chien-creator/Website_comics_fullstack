import AxiosAdmin from "../AxiosAdmin";

const GenresAPI = {
  getAll() {
    return AxiosAdmin.get(`/content-comics/genres/`);
  },

  getById(id) {
    return AxiosAdmin.get(`/content-comics/genres/${id}`);
  },

  create(data) {
    return AxiosAdmin.post(`/content-comics/genres/create/`, data);
  },

  update(id, data) {
    return AxiosAdmin.put(`/content-comics/genres/update/${id}`, data);
  },

  delete(id) {
    return AxiosAdmin.delete(`/content-comics/genres/${id}`);
  },
};

export default GenresAPI;
