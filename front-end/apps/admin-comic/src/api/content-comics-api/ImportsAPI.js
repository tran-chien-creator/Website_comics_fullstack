import AxiosAdmin from "../AxiosAdmin";

const ImportsAPI = {
  getAll() {
    return AxiosAdmin.get("/content-comics/imports");
  },
  getById(id) {
    return AxiosAdmin.get(`/content-comics/imports/${id}`);
  },
  create(data) {
    return AxiosAdmin.post("/content-comics/imports/create", data);
  },
  update(id, data) {
    return AxiosAdmin.put(`/content-comics/imports/update/${id}`, data);
  },
  updateStatus(id, status) {
    return AxiosAdmin.patch(`/content-comics/imports/status/${id}`, { status });
  },
  cancel(id) {
    return AxiosAdmin.patch(`/content-comics/imports/cancel/${id}`);
  },
  markCreated(id, comicId) {
    return AxiosAdmin.put(`/content-comics/imports/${id}/mark-created`, {
      comicId,
    });
  },
};

export default ImportsAPI;
