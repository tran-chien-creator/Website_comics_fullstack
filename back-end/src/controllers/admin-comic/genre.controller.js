import Genre from "../../models/admin-comic/genre.model.js";

export const getAllGenres = async (req, res) => {
  const data = await Genre.find();
  res.json(data);
};

export const getGenreById = async (req, res) => {
  const data = await Genre.findById(req.params.id);
  res.json(data);
};

export const createGenre = async (req, res) => {
  try {
    console.log("📥 Body nhận được:", req.body);

    const existing = await Genre.findOne({
      name: { $regex: `^${req.body.name.trim()}$`, $options: "i" },
    });

    if (existing) {
      return res.status(400).json({ message: "Tên thể loại đã tồn tại!" });
    }

    const newGenre = new Genre(req.body);
    await newGenre.save();

    res.json(newGenre);
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

export const updateGenre = async (req, res) => {
  const genre = await Genre.findById(req.params.id);

  if (!genre) {
    return res.status(404).json({ message: "Genre not found" });
  }

  Object.assign(genre, req.body);
  await genre.save();

  res.json(genre);
};

export const deleteGenre = async (req, res) => {
  await Genre.findByIdAndDelete(req.params.id);

  res.json({ message: "Genre deleted successfully" });
};
