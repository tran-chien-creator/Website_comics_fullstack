import AxiosAdmin from "../AxiosAdmin";

const UsersAPI = {
  getAll() {
    return AxiosAdmin.get("/content-comics/users");
  },

  getById(id) {
    return AxiosAdmin.get(`/content-comics/users/${id}`);
  },

  create(data) {
    return AxiosAdmin.post("/content-comics/users/create", data);
  },

  update(id, data) {
    return AxiosAdmin.put(`/content-comics/users/update/${id}`, data);
  },

  delete(id) {
    return AxiosAdmin.delete(`/content-comics/users/${id}`);
  },

  patchStatus(id, status) {
    return AxiosAdmin.patch(`/content-comics/users/${id}/status`, { status });
  },
};

export default UsersAPI;
