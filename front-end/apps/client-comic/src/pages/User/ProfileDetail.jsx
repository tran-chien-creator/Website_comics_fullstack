import { useState, useEffect, useCallback, useRef } from "react";
import { MapPin, CheckCircle, AlertCircle } from "lucide-react";
import Select from "react-select";
import AccountSidebar from "../../components/AccountSidebar.jsx";
import { getMeApi, updateProfileApi } from "../../apis/authApi.js";
import { resolveMediaUrl } from "../../utils/mediaUrl.js";

const formatVnd = (n) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(n) || 0);

const TIER_LABEL = {
  bronze: "Đồng (Bronze)",
  silver: "Bạc (Silver)",
  gold: "Vàng (Gold)",
  diamond: "Kim cương (Diamond)",
};

const defaultAvatarUrl = (seed) =>
  `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed || "user")}`;

const Toast = ({ message, type = "success", isVisible }) => {
  if (!isVisible) return null;

  const bgColor =
    type === "success"
      ? "bg-green-50 border-green-200"
      : "bg-red-50 border-red-200";
  const textColor = type === "success" ? "text-green-700" : "text-red-700";
  const Icon = type === "success" ? CheckCircle : AlertCircle;

  return (
    <div
      className={`fixed top-16 right-6 z-[200] p-4 rounded-lg border ${bgColor} ${textColor} flex items-center gap-3 shadow-lg animate-slide-in-right max-w-sm`}
    >
      <Icon size={20} />
      <span className="text-sm font-medium">{message}</span>
    </div>
  );
};

const AccountManagement = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  const [nameError, setNameError] = useState("");
  const [toastPopup, setToastPopup] = useState({
    message: "",
    type: "success",
    isVisible: false,
  });

  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formProvince, setFormProvince] = useState("");
  const [formDistrict, setFormDistrict] = useState("");
  const [formWard, setFormWard] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const avatarInputRef = useRef(null);

  /* Location states */
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [wards, setWards] = useState([]);
  const [loadingProvince, setLoadingProvince] = useState(false);
  const [loadingDistrict, setLoadingDistrict] = useState(false);
  const [loadingWard, setLoadingWard] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoadError("");
    try {
      const res = await getMeApi();
      const u = res?.data?.user;
      setUser(u || null);
      if (u) {
        setFormName(u.name || "");
        setFormPhone(u.phone || "");
        setFormProvince(u.province || "");
        setFormDistrict(u.district || "");
        setFormWard(u.ward || "");
        setFormAddress(u.address || "");
      }
    } catch (err) {
      setLoadError(
        err.response?.data?.message ||
          "Không tải được hồ sơ. Vui lòng thử lại.",
      );
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  /* Fetch provinces */
  useEffect(() => {
    const fetchProvinces = async () => {
      try {
        setLoadingProvince(true);
        const res = await fetch("https://provinces.open-api.vn/api/p/");
        const data = await res.json();
        setProvinces(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingProvince(false);
      }
    };
    fetchProvinces();
  }, []);

  /* Load districts and wards when formProvince/District changes and provinces loaded */
  useEffect(() => {
    if (formProvince && provinces.length > 0) {
      const provinceOption = provinces.find((p) => p.name === formProvince);
      if (provinceOption) {
        const fetchDistricts = async () => {
          try {
            setLoadingDistrict(true);
            const res = await fetch(
              `https://provinces.open-api.vn/api/p/${provinceOption.code}?depth=2`,
            );
            const data = await res.json();
            setDistricts(data.districts || []);
          } catch (err) {
            console.error(err);
          } finally {
            setLoadingDistrict(false);
          }
        };
        fetchDistricts();
      }
    } else {
      setDistricts([]);
      setWards([]);
    }
  }, [formProvince, provinces]);

  useEffect(() => {
    if (formDistrict && districts.length > 0) {
      const districtOption = districts.find((d) => d.name === formDistrict);
      if (districtOption) {
        const fetchWards = async () => {
          try {
            setLoadingWard(true);
            const res = await fetch(
              `https://provinces.open-api.vn/api/d/${districtOption.code}?depth=2`,
            );
            const data = await res.json();
            setWards(data.wards || []);
          } catch (err) {
            console.error(err);
          } finally {
            setLoadingWard(false);
          }
        };
        fetchWards();
      }
    } else {
      setWards([]);
    }
  }, [formDistrict, districts]);

  useEffect(() => {
    if (!toastPopup.isVisible) return;
    const timer = setTimeout(() => {
      setToastPopup((t) => ({ ...t, isVisible: false }));
    }, 2000);
    return () => clearTimeout(timer);
  }, [toastPopup.isVisible]);

  const showToastPopup = (message, type = "success") => {
    setToastPopup({ message, type, isVisible: true });
  };

  /* Province change */
  const handleProvinceChange = async (option) => {
    setFormProvince(option.label);
    setFormDistrict("");
    setFormWard("");
    setDistricts([]);
    setWards([]);

    if (!option) return;

    try {
      setLoadingDistrict(true);
      const res = await fetch(
        `https://provinces.open-api.vn/api/p/${option.value}?depth=2`,
      );
      const data = await res.json();
      setDistricts(data.districts || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDistrict(false);
    }
  };

  /* District change */
  const handleDistrictChange = async (option) => {
    setFormDistrict(option.label);
    setFormWard("");
    setWards([]);

    if (!option) return;

    try {
      setLoadingWard(true);
      const res = await fetch(
        `https://provinces.open-api.vn/api/d/${option.value}?depth=2`,
      );
      const data = await res.json();
      setWards(data.wards || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingWard(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaveMessage("");
    setSaveError("");
    setNameError("");

    const trimmedName = formName.trim();
    if (!trimmedName) {
      setNameError("Họ và tên không được để trống.");
      return;
    }
    if (trimmedName.length < 2) {
      setNameError("Họ và tên phải có ít nhất 2 ký tự.");
      return;
    }

    setSaving(true);
    try {
      const res = await updateProfileApi({
        name: trimmedName,
        phone: formPhone,
        province: formProvince,
        district: formDistrict,
        ward: formWard,
        address: formAddress,
      });
      const u = res?.data?.user;
      if (u) {
        setUser(u);
        setFormName(u.name || "");
        setFormPhone(u.phone || "");
        setFormProvince(u.province || "");
        setFormDistrict(u.district || "");
        setFormWard(u.ward || "");
        setFormAddress(u.address || "");
        const av = u.avatar || "";
        localStorage.setItem("userAvatar", av);
        window.dispatchEvent(new Event("auth-change"));
      }
      setSaveMessage(res?.data?.message || "Đã lưu.");
      showToastPopup(
        res?.data?.message || "Cập nhật hồ sơ thành công.",
        "success",
      );
    } catch (err) {
      setSaveError(
        err.response?.data?.message || "Lưu thất bại. Vui lòng thử lại.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;

    setAvatarError("");
    setSaveMessage("");
    setNameError("");

    if (!file.type.startsWith("image/")) {
      setAvatarError("Vui lòng chọn file ảnh.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError("Ảnh phải nhỏ hơn 5MB.");
      return;
    }

    setAvatarUploading(true);
    try {
      const fd = new FormData();
      const trimmedName = formName.trim();
      if (trimmedName) {
        fd.append("name", trimmedName);
      }
      fd.append("phone", formPhone.trim());
      fd.append("province", formProvince.trim());
      fd.append("district", formDistrict.trim());
      fd.append("ward", formWard.trim());
      fd.append("address", formAddress.trim());
      fd.append("avatar", file);

      const res = await updateProfileApi(fd);
      const u = res?.data?.user;
      if (u) {
        setUser(u);
        setFormName(u.name || "");
        setFormPhone(u.phone || "");
        setFormProvince(u.province || "");
        setFormDistrict(u.district || "");
        setFormWard(u.ward || "");
        setFormAddress(u.address || "");
        localStorage.setItem("userAvatar", u.avatar || "");
        window.dispatchEvent(new Event("auth-change"));
      }
      const msg = res?.data?.message || "Đã cập nhật ảnh đại diện.";
      setSaveMessage(msg);
      showToastPopup(msg, "success");
    } catch (err) {
      setAvatarError(
        err.response?.data?.message || "Tải ảnh thất bại. Vui lòng thử lại.",
      );
    } finally {
      setAvatarUploading(false);
    }
  };

  const avatarSrc =
    resolveMediaUrl(user?.avatar?.trim()) ||
    defaultAvatarUrl(user?.email || user?.name);
  const tierKey = user?.tier || "bronze";
  const tierLabel = TIER_LABEL[tierKey] || tierKey;
  const joinedAt = user?.createdAt
    ? new Date(user.createdAt).toLocaleString("vi-VN")
    : "—";

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center text-gray-600">
        Đang tải hồ sơ…
      </div>
    );
  }

  if (loadError || !user) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
        <p className="text-red-600">
          {loadError || "Không có dữ liệu người dùng."}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 font-sans text-gray-800">
      <Toast {...toastPopup} />
      <style>{`
        @keyframes slide-in-right {
          from { transform: translateX(400px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .animate-slide-in-right { animation: slide-in-right 0.3s ease-out; }
      `}</style>
      <div className="mx-auto max-w-7xl px-4 lg:px-6 flex flex-col md:flex-row gap-6">
        <AccountSidebar />

        <main className="flex-1 bg-white rounded-md shadow-sm p-6">
          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-6">Tổng quan</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-y-6 gap-x-4 mb-6">
              <div>
                <p className="text-sm text-gray-500 mb-1">Email</p>
                <p className="font-medium">{user.email}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Họ và tên</p>
                <p className="font-medium">{user.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Nhóm khách hàng</p>
                <p className="font-medium">{tierLabel}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">
                  Đã tích lũy tiêu (6 tháng)
                </p>
                <p className="font-medium">
                  {formatVnd(user.totalSpent6Months ?? 0)}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-sm text-gray-500 mb-1">Ngày tham gia</p>
                <p className="font-medium">{joinedAt}</p>
              </div>
            </div>

            <hr className="border-gray-100 my-6" />

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-8">
              <div className="w-32 h-32 rounded-full border-2 border-gray-100 overflow-hidden shadow-sm">
                <img
                  src={avatarSrc}
                  alt="Avatar"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = defaultAvatarUrl(user.email);
                  }}
                />
              </div>

              <div className="flex flex-col justify-center min-h-32 gap-3">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
                <button
                  type="button"
                  className="w-fit px-4 py-2 border border-blue-500 text-blue-500 rounded text-sm font-medium hover:bg-blue-50 disabled:opacity-60"
                  disabled={avatarUploading}
                  onClick={() => avatarInputRef.current?.click()}
                >
                  {avatarUploading ? "Đang tải ảnh…" : "Sửa ảnh đại diện"}
                </button>
                {avatarError && (
                  <p className="text-sm text-red-600">{avatarError}</p>
                )}
                <div className="text-sm text-gray-500">
                  <p>Ảnh tối đa 5MB (JPEG, PNG, WebP…)</p>
                  <p>
                    File được lưu trên máy chủ và hiển thị trên tài khoản của
                    bạn
                  </p>
                </div>
              </div>
            </div>

            <hr className="border-gray-100 my-8" />
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-6">Cá nhân</h2>

            {saveMessage && (
              <p className="text-sm text-green-600 mb-4">{saveMessage}</p>
            )}
            {saveError && (
              <p className="text-sm text-red-600 mb-4">{saveError}</p>
            )}

            <form onSubmit={handleSaveProfile} className="max-w-md space-y-4">
              <div>
                <input
                  type="text"
                  placeholder="Họ và tên"
                  className="w-full border px-3 py-2 rounded-md"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                />
                {nameError && (
                  <p className="mt-1 text-xs text-red-600">{nameError}</p>
                )}
              </div>

              <input
                type="text"
                placeholder="Số điện thoại"
                className="w-full border px-3 py-2 rounded-md"
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
              />

              {/* Tỉnh / Thành phố */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Tỉnh / Thành phố
                </label>
                <div className="relative">
                  <Select
                    placeholder="Chọn tỉnh / thành"
                    options={provinces.map((p) => ({
                      value: p.code,
                      label: p.name,
                    }))}
                    value={
                      provinces
                        .map((p) => ({ value: p.code, label: p.name }))
                        .find((opt) => opt.label === formProvince) || null
                    }
                    onChange={handleProvinceChange}
                    maxMenuHeight={180}
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                  />
                  {loadingProvince && (
                    <span className="absolute right-8 top-1/2 -translate-y-1/2 text-xs text-blue-500">
                      ...
                    </span>
                  )}
                </div>
              </div>

              {/* Quận / Huyện */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Quận / Huyện
                </label>
                <div className="relative">
                  <Select
                    placeholder={
                      formProvince ? "Chọn quận / huyện" : "Chọn tỉnh trước"
                    }
                    isDisabled={!formProvince}
                    options={districts.map((d) => ({
                      value: d.code,
                      label: d.name,
                    }))}
                    value={
                      districts
                        .map((d) => ({ value: d.code, label: d.name }))
                        .find((opt) => opt.label === formDistrict) || null
                    }
                    onChange={handleDistrictChange}
                    maxMenuHeight={180}
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                  />
                  {loadingDistrict && (
                    <span className="absolute right-8 top-1/2 -translate-y-1/2 text-xs text-blue-500">
                      ...
                    </span>
                  )}
                </div>
              </div>

              {/* Phường / Xã */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Phường / Xã
                </label>
                <div className="relative">
                  <Select
                    placeholder={
                      formDistrict ? "Chọn phường / xã" : "Chọn quận trước"
                    }
                    isDisabled={!formDistrict}
                    options={wards.map((w) => ({
                      value: w.code,
                      label: w.name,
                    }))}
                    value={
                      wards
                        .map((w) => ({ value: w.code, label: w.name }))
                        .find((opt) => opt.label === formWard) || null
                    }
                    onChange={(option) => setFormWard(option.label)}
                    maxMenuHeight={180}
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                  />
                  {loadingWard && (
                    <span className="absolute right-8 top-1/2 -translate-y-1/2 text-xs text-blue-500">
                      ...
                    </span>
                  )}
                </div>
              </div>

              <input
                type="text"
                placeholder="Địa chỉ (số nhà, đường…)"
                className="w-full border px-3 py-2 rounded-md"
                value={formAddress}
                onChange={(e) => setFormAddress(e.target.value)}
              />

              <div className="flex justify-end">
                <span className="text-blue-500 text-sm flex items-center opacity-60 cursor-not-allowed">
                  <MapPin className="w-4 h-4 mr-1" />
                  Quản lý địa chỉ
                </span>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="bg-blue-600 text-white px-6 py-2 rounded-md disabled:opacity-60"
              >
                {saving ? "Đang lưu…" : "Lưu thay đổi"}
              </button>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
};

export default AccountManagement;
