import AxiosAdmin from "../AxiosAdmin";

const ComicsAPI = {
  getAll() {
    return AxiosAdmin.get("/content-comics/comics");
  },

  getById(id) {
    return AxiosAdmin.get(`/content-comics/comics/${id}`);
  },

  create(data) {
    return AxiosAdmin.post("/content-comics/comics/create", data, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  update(id, data) {
    return AxiosAdmin.put(`/content-comics/comics/update/${id}`, data, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  importBulk(formData, onUploadProgress) {
    return AxiosAdmin.post("/api/comics/import", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress,
      timeout: 120000,
    });
  },

  delete(id) {
    return AxiosAdmin.delete(`/content-comics/comics/${id}`);
  },

  getStocks() {
    return AxiosAdmin.get("/content-comics/comics/stocks");
  },

  updateStockStatus(id, status) {
    return AxiosAdmin.patch(`/content-comics/comics/stocks/${id}/status`, {
      status,
    });
  },
  getStockById: (id) => {
    return AxiosAdmin.get(`/content-comics/comics/stocks/${id}`);
  },
};

export default ComicsAPI;
