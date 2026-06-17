import AxiosAdmin from "../AxiosAdmin";

const CategoriesAPI = {
  getAll() {
    return AxiosAdmin.get(`/content-comics/categories/`);
  },

  getById(id) {
    return AxiosAdmin.get(`/content-comics/categories/${id}`);
  },

  create(data) {
    return AxiosAdmin.post(`/content-comics/categories/create/`, data);
  },

  update(id, data) {
    return AxiosAdmin.put(`/content-comics/categories/update/${id}`, data);
  },

  delete(id) {
    return AxiosAdmin.delete(`/content-comics/categories/${id}`);
  },
};

export default CategoriesAPI;
