import Order from "../../models/admin-comic/order.model.js";
import Genre from "../../models/admin-comic/genre.model.js";
import Favorite from "../../models/client-comic/favorite.model.js";
import Cart from "../../models/client-comic/cart.model.js";
import Review from "../../models/client-comic/review.model.js";
import mongoose from "mongoose";
import { spawn } from "child_process";
import path from "path";
import readline from "readline";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const pythonPredictPath = path.resolve(
  __dirname,
  "../../../../recommend-python/predict.py",
);
const pythonPredictRelatedPath = path.resolve(
  __dirname,
  "../../../../recommend-python/predict_related.py",
);

const pythonProcessTimeoutMs = 5000;
const recommendationCache = new Map();
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes — primary invalidation on cart/favorite

/* ================= Python persistent processes ================= */

const createPythonProcessManager = ({ scriptPath, serveFlag }) => {
  let childProcess = null;
  let requestCounter = 1;
  const resolvers = new Map();

  const rejectAll = (message) => {
    for (const [, resolver] of resolvers) {
      clearTimeout(resolver.timeout);
      resolver.reject(new Error(message));
    }
    resolvers.clear();
  };

  const handleLine = (line) => {
    try {
      const payload = JSON.parse(line);
      const { requestId, results, error } = payload;
      const resolver = resolvers.get(requestId);
      if (!resolver) return;

      clearTimeout(resolver.timeout);
      resolvers.delete(requestId);

      if (error) {
        resolver.reject(new Error(error));
      } else {
        resolver.resolve(Array.isArray(results) ? results : []);
      }
    } catch (err) {
      console.error("Failed to parse Python response:", err, line);
    }
  };

  const start = () => {
    if (childProcess && !childProcess.killed) return;

    childProcess = spawn("python", [scriptPath, serveFlag], {
      cwd: path.dirname(scriptPath),
      stdio: ["pipe", "pipe", "pipe"],
      env: globalThis.process.env,
    });

    const rl = readline.createInterface({ input: childProcess.stdout });
    rl.on("line", handleLine);

    childProcess.stderr.on("data", (chunk) => {
      console.error(
        `Python stderr (${path.basename(scriptPath)}):`,
        chunk.toString(),
      );
    });

    childProcess.on("exit", (code, signal) => {
      childProcess = null;
      rejectAll(`Python process exited (code=${code}, signal=${signal})`);
    });

    childProcess.on("error", (error) => {
      childProcess = null;
      rejectAll(`Python process failed: ${error.message}`);
    });
  };

  const call = async (payload) => {
    if (!childProcess || childProcess.killed) {
      start();
    }

    if (!childProcess || !childProcess.stdin.writable) {
      throw new Error("Python predictor is not available");
    }

    const requestId = String(requestCounter++);
    const body = JSON.stringify({ requestId, ...payload });

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        resolvers.delete(requestId);
        reject(new Error("Python recommendation request timed out"));
      }, pythonProcessTimeoutMs);

      resolvers.set(requestId, { resolve, reject, timeout });

      try {
        childProcess.stdin.write(`${body}\n`);
      } catch (err) {
        clearTimeout(timeout);
        resolvers.delete(requestId);
        reject(err);
      }
    });
  };

  return { call, start };
};

const userPredictor = createPythonProcessManager({
  scriptPath: pythonPredictPath,
  serveFlag: "--serve",
});

const relatedPredictor = createPythonProcessManager({
  scriptPath: pythonPredictRelatedPath,
  serveFlag: "--serve",
});

const callPythonPredict = (userId, topN = 10, excludeComicIds = []) =>
  userPredictor.call({
    userId: String(userId),
    topN,
    excludeComicIds: excludeComicIds.map(String),
  });

const callPythonRelated = (comicId, topN = 10) =>
  relatedPredictor.call({ comicId: String(comicId), topN });

/* ================= Cache invalidation ================= */

export const invalidateUserRecommendCache = (userId) => {
  if (!userId) return;
  recommendationCache.delete(`recommend_${String(userId)}`);
};

/* ================= Helpers ================= */

const isValidObjectId = (value) => mongoose.Types.ObjectId.isValid(value);
const Comic = () => mongoose.model("Comics");

const dedupeIds = (ids = []) => {
  const seen = new Set();
  const result = [];
  for (const id of ids) {
    const value = String(id);
    if (!value || seen.has(value)) continue;
    seen.add(value);
    result.push(value);
  }
  return result;
};

/** "Conan - Tập 3" → "thám tử lừng danh conan" */
const extractSeriesKey = (name = "") => {
  let key = String(name).trim();
  key = key.replace(/\s*-\s*Tập\s*\d+.*$/i, "");
  key = key.replace(/\s*-\s*Vol\.?\s*\d+.*$/i, "");
  key = key.replace(/\s*-\s*\d+\s*$/i, "");
  return key.trim().toLowerCase();
};

const escapeRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** "thám tử lừng danh conan" → "conan"; "doraemon và ..." → "doraemon" */
const extractFranchiseToken = (seriesKey = "") => {
  const tokens = String(seriesKey).toLowerCase().split(/\s+/).filter(Boolean);
  const latinTokens = tokens.filter((token) => /^[a-z0-9][a-z0-9-]*$/i.test(token));
  if (latinTokens.length) return latinTokens[latinTokens.length - 1];
  const first = tokens[0];
  return first && first.length >= 4 ? first : null;
};

const expandGenreIdsByName = async (genreObjectIds = []) => {
  if (!genreObjectIds.length) return [];

  const genres = await Genre.find({ _id: { $in: genreObjectIds } })
    .select("name")
    .lean();

  const names = [...new Set(genres.map((genre) => genre.name).filter(Boolean))];
  if (!names.length) return genreObjectIds;

  const matched = await Genre.find({ name: { $in: names } }).select("_id").lean();
  return matched.map((genre) => genre._id);
};

const toObjectIds = (ids = []) =>
  ids
    .filter((id) => isValidObjectId(id))
    .map((id) => new mongoose.Types.ObjectId(id));

/** Hồ sơ sở thích từ favorite, cart, order, review */
const buildUserTasteProfile = async (userObjectId) => {
  const [favorites, cart, orders, reviews] = await Promise.all([
    Favorite.find({ userId: userObjectId })
      .sort({ createdAt: -1 })
      .select("comicId")
      .lean(),
    Cart.findOne({ user: userObjectId }).select("items.comicId").lean(),
    Order.find({ userId: userObjectId, status: "completed" })
      .select("items.comicId")
      .lean(),
    Review.find({ user: userObjectId, status: "approved" })
      .select("comic")
      .lean(),
  ]);

  const favoriteIds = favorites
    .map((item) => item.comicId?.toString())
    .filter(Boolean);

  const cartIds = (cart?.items || [])
    .map((item) => (item.comicId?._id || item.comicId)?.toString())
    .filter(Boolean);

  const orderComicIds = orders.flatMap((order) =>
    (order.items || [])
      .map((item) => (item.comicId?._id || item.comicId)?.toString())
      .filter(Boolean),
  );

  const reviewComicIds = reviews
    .map((item) => item.comic?.toString())
    .filter(Boolean);

  const allInteractionIds = dedupeIds([
    ...favoriteIds,
    ...cartIds,
    ...orderComicIds,
    ...reviewComicIds,
  ]);

  const excludeIds = dedupeIds([...favoriteIds, ...cartIds]);

  if (!allInteractionIds.length) {
    return {
      excludeIds,
      excludeObjectIds: toObjectIds(excludeIds),
      genreIds: [],
      genreIdStrings: [],
      categoryIds: new Set(),
      seriesKeys: new Set(),
      franchiseTokens: new Set(),
      authors: new Set(),
      interactedComics: [],
    };
  }

  const interactedComics = await Comic()
    .find({
      _id: { $in: toObjectIds(allInteractionIds) },
      status: "selling",
    })
    .select("name genres category views rating author")
    .lean();

  const genreIdSet = new Set();
  const categoryIds = new Set();
  const seriesKeys = new Set();
  const franchiseTokens = new Set();
  const authors = new Set();

  for (const comic of interactedComics) {
    const seriesKey = extractSeriesKey(comic.name);
    seriesKeys.add(seriesKey);

    const franchise = extractFranchiseToken(seriesKey);
    if (franchise) franchiseTokens.add(franchise);

    if (comic.category) categoryIds.add(String(comic.category));
    if (comic.author?.trim()) authors.add(comic.author.trim());

    for (const genre of comic.genres || []) {
      genreIdSet.add(String(genre));
    }
  }

  const rawGenreIds = [...genreIdSet].map(
    (id) => new mongoose.Types.ObjectId(id),
  );
  const expandedGenreIds = await expandGenreIdsByName(rawGenreIds);

  return {
    excludeIds,
    excludeObjectIds: toObjectIds(excludeIds),
    genreIds: expandedGenreIds,
    genreIdStrings: expandedGenreIds.map((id) => String(id)),
    categoryIds,
    seriesKeys,
    franchiseTokens,
    authors,
    interactedComics,
  };
};

const scoreComicForUser = (comic, profile, ncfRankMap) => {
  let relevance = 0;
  let total = 0;

  const comicGenreSet = new Set((comic.genres || []).map((g) => String(g)));
  let genreOverlap = 0;
  for (const genreId of profile.genreIdStrings || []) {
    if (comicGenreSet.has(genreId)) genreOverlap += 1;
  }
  if (genreOverlap > 0) {
    relevance += 1;
    total += genreOverlap * 5;
  }

  if (
    comic.category &&
    profile.categoryIds.has(String(comic.category))
  ) {
    relevance += 1;
    total += 4;
  }

  const comicSeries = extractSeriesKey(comic.name);
  if (comicSeries.length >= 2 && profile.seriesKeys.has(comicSeries)) {
    relevance += 1;
    total += 20;
  }

  const comicNameLower = String(comic.name || "").toLowerCase();
  for (const token of profile.franchiseTokens || []) {
    if (token.length >= 4 && comicNameLower.includes(token)) {
      relevance += 1;
      total += 12;
      break;
    }
  }

  if (comic.author?.trim() && profile.authors?.has(comic.author.trim())) {
    relevance += 1;
    total += 6;
  }

  const ncfBoost = ncfRankMap.get(comic._id.toString()) || 0;
  total += ncfBoost;
  total += Math.log10((comic.views || 0) + 1) * 0.5;
  total += (comic.rating || 0) * 0.3;

  return { relevance, total };
};

const fetchCandidateComics = async (profile) => {
  const candidateMap = new Map();
  const baseQuery = {
    status: "selling",
    ...(profile.excludeObjectIds.length
      ? { _id: { $nin: profile.excludeObjectIds } }
      : {}),
  };

  const orClause = [];
  if (profile.genreIds.length) {
    orClause.push({ genres: { $in: profile.genreIds } });
  }
  if (profile.categoryIds.size) {
    orClause.push({
      category: {
        $in: [...profile.categoryIds].map(
          (id) => new mongoose.Types.ObjectId(id),
        ),
      },
    });
  }

  if (profile.authors?.size) {
    orClause.push({ author: { $in: [...profile.authors] } });
  }

  for (const token of profile.franchiseTokens || []) {
    if (token.length >= 4) {
      orClause.push({ name: { $regex: escapeRegex(token), $options: "i" } });
    }
  }

  if (orClause.length) {
    const byTaste = await Comic()
      .find({ ...baseQuery, $or: orClause })
      .select("name genres category views rating author")
      .sort({ views: -1, rating: -1 })
      .limit(250)
      .lean();

    for (const comic of byTaste) {
      candidateMap.set(comic._id.toString(), comic);
    }
  }

  for (const seriesKey of profile.seriesKeys) {
    if (!seriesKey || seriesKey.length < 2) continue;

    const pattern = new RegExp(
      `^${escapeRegex(seriesKey)}(\\s*-\\s*Tập|\\s*-\\s*\\d+|\\s*-\\s*Vol|$)`,
      "i",
    );

    const sameSeries = await Comic()
      .find({ ...baseQuery, name: pattern })
      .select("name genres category views rating author")
      .sort({ views: -1, rating: -1 })
      .limit(30)
      .lean();

    for (const comic of sameSeries) {
      candidateMap.set(comic._id.toString(), comic);
    }
  }

  return [...candidateMap.values()];
};

const buildNcfRankMap = (ncfIds = []) => {
  const map = new Map();
  ncfIds.forEach((id, index) => {
    map.set(String(id), Math.max(ncfIds.length - index, 0));
  });
  return map;
};

/** Chỉ giữ truyện cùng series / thể loại / danh mục với hành vi user */
const getHybridRecommendIds = async (profile, ncfIds = [], topN = 10) => {
  if (!profile.interactedComics.length) return [];

  const candidates = await fetchCandidateComics(profile);
  const ncfRankMap = buildNcfRankMap(ncfIds);

  const scored = candidates
    .map((comic) => {
      const { relevance, total } = scoreComicForUser(
        comic,
        profile,
        ncfRankMap,
      );
      return { id: comic._id.toString(), relevance, total };
    })
    .filter((item) => item.relevance > 0)
    .sort((a, b) => b.total - a.total);

  let rankedIds = dedupeIds(scored.map((item) => item.id)).slice(0, topN);

  if (rankedIds.length >= topN) return rankedIds;

  const seen = new Set([...rankedIds, ...profile.excludeIds]);

  for (const ncfId of ncfIds) {
    if (rankedIds.length >= topN) break;
    const id = String(ncfId);
    if (seen.has(id)) continue;

    const comic = await Comic()
      .findOne({ _id: id, status: "selling" })
      .select("name genres category views rating")
      .lean();

    if (!comic) continue;

    const { relevance } = scoreComicForUser(comic, profile, ncfRankMap);
    if (relevance > 0) {
      rankedIds.push(id);
      seen.add(id);
    }
  }

  return rankedIds.slice(0, topN);
};

const fetchComicsByIds = async (ids = []) => {
  if (!ids.length) return [];

  const comics = await Comic()
    .find({ _id: { $in: ids }, status: "selling" })
    .select("name title slug thumbnail price oldPrice category genres")
    .lean();

  const comicMap = new Map(
    comics.map((comic) => [comic._id.toString(), comic]),
  );
  return ids.map((id) => comicMap.get(id.toString())).filter(Boolean);
};

/* ================= Trending / cold start ================= */

export const getTrending = async () => {
  const result = await Order.aggregate([
    { $match: { status: "completed" } },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.comicId",
        totalSold: { $sum: "$items.quantity" },
      },
    },
    { $sort: { totalSold: -1 } },
    { $limit: 10 },
    {
      $lookup: {
        from: "comics",
        localField: "_id",
        foreignField: "_id",
        as: "comic",
      },
    },
    { $unwind: "$comic" },
    {
      $project: {
        _id: 0,
        comicId: "$comic._id",
        name: "$comic.name",
        slug: "$comic.slug",
        thumbnail: "$comic.thumbnail",
        price: "$comic.price",
        totalSold: 1,
      },
    },
  ]);

  return result;
};

const getTopFavorites = async (limit = 10) => {
  const favoriteRanking = await Favorite.aggregate([
    {
      $group: {
        _id: "$comicId",
        favoriteCount: { $sum: 1 },
      },
    },
    { $sort: { favoriteCount: -1 } },
    { $limit: limit },
  ]);

  if (!favoriteRanking.length) return [];

  const favoriteIds = favoriteRanking.map((item) => item._id);
  const favorites = await Comic()
    .find({ _id: { $in: favoriteIds }, status: "selling" })
    .select("name thumbnail price slug")
    .lean();

  const comicMap = new Map(
    favorites.map((comic) => [comic._id.toString(), comic]),
  );
  return favoriteIds.map((id) => comicMap.get(id.toString())).filter(Boolean);
};

const getTopViewed = async (limit = 10) => {
  return await Comic()
    .find({ status: "selling" })
    .sort({ views: -1 })
    .select("name thumbnail price slug views")
    .limit(limit)
    .lean();
};

const getColdStartRecommendations = async (limit = 10) => {
  const trending = await getTrending();
  const viewed = await getTopViewed(limit);
  const favorites = await getTopFavorites(limit);

  const result = [];
  const seen = new Set();

  const pushUnique = (items) => {
    for (const item of items) {
      const id = item._id?.toString() || item.comicId?.toString();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      result.push(item);
      if (result.length >= limit) break;
    }
  };

  pushUnique(trending);
  if (result.length < limit) pushUnique(viewed);
  if (result.length < limit) pushUnique(favorites);

  return result.slice(0, limit);
};

const getTopPopularIds = async (limit = 10) => {
  const comics = await Comic()
    .find({ status: "selling" })
    .sort({ views: -1, rating: -1 })
    .limit(limit)
    .select("_id")
    .lean();

  return comics.map((comic) => comic._id.toString());
};

const getRelatedFallback = async (comicId, limit = 10) => {
  if (isValidObjectId(comicId)) {
    const comic = await Comic()
      .findOne({ _id: comicId, status: "selling" })
      .select("genres category author")
      .lean();

    if (comic) {
      const genreQuery = Array.isArray(comic.genres) && comic.genres.length > 0;
      const fallbackQuery = {
        _id: { $ne: comic._id },
        status: "selling",
      };

      if (genreQuery) {
        fallbackQuery.$or = [
          { author: comic.author },
          { genres: { $in: comic.genres } },
          { category: comic.category },
        ];
      } else if (comic.category) {
        fallbackQuery.category = comic.category;
      }

      const related = await Comic()
        .find(fallbackQuery)
        .sort({ views: -1, rating: -1 })
        .limit(limit)
        .select("_id")
        .lean();

      if (related.length > 0) {
        return related.map((item) => item._id.toString());
      }
    }
  }

  return await getTopPopularIds(limit);
};

/* ================= Public APIs ================= */

export const getRelatedByComic = async (comicId, topN = 10) => {
  const cacheKey = `related_${comicId}_${topN}`;
  const cached = recommendationCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  const sourceComic = isValidObjectId(comicId)
    ? await Comic()
        .findOne({ _id: comicId, status: "selling" })
        .select("name genres category author")
        .lean()
    : null;

  let relatedComicIds = [];
  try {
    relatedComicIds = await callPythonRelated(comicId, topN * 3);
  } catch (err) {
    console.error("Related recommendation failed:", err);
  }

  relatedComicIds = relatedComicIds.filter((id) => id && id !== comicId);

  if (sourceComic) {
    const sourceSeriesKey = extractSeriesKey(sourceComic.name);
    const sourceFranchise = extractFranchiseToken(sourceSeriesKey);
    const expandedGenres = await expandGenreIdsByName(sourceComic.genres || []);

    const sourceProfile = {
      genreIdStrings: expandedGenres.map((g) => String(g)),
      categoryIds: new Set(
        sourceComic.category ? [String(sourceComic.category)] : [],
      ),
      seriesKeys: new Set([sourceSeriesKey]),
      franchiseTokens: new Set(sourceFranchise ? [sourceFranchise] : []),
      authors: new Set(
        sourceComic.author?.trim() ? [sourceComic.author.trim()] : [],
      ),
    };

    const relatedDocs = await Comic()
      .find({
        _id: { $in: toObjectIds(relatedComicIds) },
        status: "selling",
      })
      .select("name genres category views rating")
      .lean();

    const ncfRankMap = buildNcfRankMap(relatedComicIds);
    relatedComicIds = relatedDocs
      .map((comic) => {
        const { relevance, total } = scoreComicForUser(
          comic,
          sourceProfile,
          ncfRankMap,
        );
        return { id: comic._id.toString(), relevance, total };
      })
      .filter((item) => item.relevance > 0)
      .sort((a, b) => b.total - a.total)
      .map((item) => item.id);
  }

  relatedComicIds = dedupeIds(relatedComicIds).slice(0, topN);

  if (!relatedComicIds.length) {
    relatedComicIds = await getRelatedFallback(comicId, topN);
  }

  const relatedComics = await fetchComicsByIds(relatedComicIds);

  recommendationCache.set(cacheKey, {
    data: relatedComics,
    timestamp: Date.now(),
  });

  return relatedComics;
};

const hasUserInteraction = async (userObjectId) => {
  const [favoriteCount, reviewCount, orderCount, cartCount] = await Promise.all([
    Favorite.countDocuments({ userId: userObjectId }),
    Review.countDocuments({ user: userObjectId }),
    Order.countDocuments({ userId: userObjectId, status: "completed" }),
    Cart.countDocuments({ user: userObjectId, "items.0": { $exists: true } }),
  ]);

  return favoriteCount + reviewCount + orderCount + cartCount > 0;
};

export const getRecommendByUser = async (userId, topN = 10) => {
  try {
    if (!userId || !isValidObjectId(userId)) {
      return await getColdStartRecommendations(topN);
    }

    const userObjectId = new mongoose.Types.ObjectId(userId);
    const userHasInteraction = await hasUserInteraction(userObjectId);

    if (!userHasInteraction) {
      return await getColdStartRecommendations(topN);
    }

    const cacheKey = `recommend_${userId}`;
    const cached = recommendationCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }

    const profile = await buildUserTasteProfile(userObjectId);

    let ncfIds = [];
    try {
      ncfIds = await callPythonPredict(userId, Math.max(topN * 3, 30), profile.excludeIds);
    } catch (error) {
      console.error("NCF prediction failed:", error.message);
    }

    let rankedIds = await getHybridRecommendIds(profile, ncfIds, topN);

    if (!rankedIds.length) {
      return await getColdStartRecommendations(topN);
    }

    const result = await fetchComicsByIds(rankedIds);

    if (!result.length) {
      return await getColdStartRecommendations(topN);
    }

    recommendationCache.set(cacheKey, {
      data: result,
      timestamp: Date.now(),
    });

    return result;
  } catch (error) {
    console.error("Recommend error:", error);
    return await getColdStartRecommendations(topN);
  }
};

/** Warm up Python processes when the API server starts */
export const warmupRecommendationProcesses = () => {
  try {
    userPredictor.start();
    relatedPredictor.start();
  } catch (err) {
    console.error("Failed to warm up recommendation processes:", err);
  }
};
