const GUEST_TOKEN_KEY = "guest_cart_token";

const randomPart = () => Math.random().toString(36).slice(2, 10);

const storage = typeof window !== "undefined" ? window.sessionStorage : null;

export const ensureGuestToken = () => {
  if (!storage) return "";
  let token = storage.getItem(GUEST_TOKEN_KEY);
  if (!token) {
    token = `guest_${Date.now()}_${randomPart()}`;
    storage.setItem(GUEST_TOKEN_KEY, token);
  }
  return token;
};

export const getGuestToken = () => {
  if (!storage) return "";
  return storage.getItem(GUEST_TOKEN_KEY) || "";
};

export const resetGuestToken = () => {
  if (!storage) return;
  storage.removeItem(GUEST_TOKEN_KEY);
};
