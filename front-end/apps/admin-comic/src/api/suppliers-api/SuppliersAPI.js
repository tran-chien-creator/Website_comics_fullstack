import AxiosAdmin from "../AxiosAdmin";

const SuppliersAPI = {
  getAll() {
    return AxiosAdmin.get(`/content-comics/suppliers/`);
  },

  getById(id) {
    return AxiosAdmin.get(`/content-comics/suppliers/${id}`);
  },

  create(data) {
    return AxiosAdmin.post(`/content-comics/suppliers/create/`, data);
  },

  update(id, data) {
    return AxiosAdmin.put(`/content-comics/suppliers/update/${id}`, data);
  },

  delete(id) {
    return AxiosAdmin.delete(`/content-comics/suppliers/delete/${id}`);
  },
};

export default SuppliersAPI;
