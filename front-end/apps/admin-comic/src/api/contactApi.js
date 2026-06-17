import AxiosAdmin from "./AxiosAdmin";

const ContactAPI = {
  getAll() {
    return AxiosAdmin.get("/api/contact");
  },

  getById(id) {
    return AxiosAdmin.get(`/api/contact/${id}`);
  },

  updateStatus(id, data) {
    return AxiosAdmin.patch(`/api/contact/${id}/status`, data);
  },

  delete(id) {
    return AxiosAdmin.delete(`/api/contact/${id}`);
  },
};

export default ContactAPI;
