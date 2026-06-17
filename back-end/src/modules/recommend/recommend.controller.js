import * as recommendService from "./recommend.service.js";

export const getTrendingController = async (req, res) => {
  try {
    const data = await recommendService.getTrending();
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getRecommendByUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const data = await recommendService.getRecommendByUser(userId);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getRelatedByComic = async (req, res) => {
  try {
    const { comicId } = req.params;
    const data = await recommendService.getRelatedByComic(comicId);
    res.json(data);
  } catch (err) {
    console.error("GET RELATED BY COMIC ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};
