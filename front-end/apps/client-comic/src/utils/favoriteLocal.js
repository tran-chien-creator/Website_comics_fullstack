export const getLocalFavorites = () => {
  return JSON.parse(localStorage.getItem("favorites") || "[]");
};

export const saveLocalFavorites = (data) => {
  localStorage.setItem("favorites", JSON.stringify(data));
};

export const toggleLocalFavorite = (comicId) => {
  let list = getLocalFavorites();

  if (list.includes(comicId)) {
    list = list.filter((id) => id !== comicId);
  } else {
    list.push(comicId);
  }

  saveLocalFavorites(list);
  return list;
};
