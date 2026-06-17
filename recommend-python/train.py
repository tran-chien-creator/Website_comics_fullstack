import argparse
import json
import os
from pathlib import Path

import numpy as np
import pandas as pd
from pymongo import MongoClient
import tensorflow as tf

from model import build_ncf


EarlyStopping = tf.keras.callbacks.EarlyStopping
DEFAULT_MONGO_URI = "mongodb://localhost:27017"
DEFAULT_DB_NAME = "website_comics"
MODEL_DIR = Path(__file__).resolve().parent / "model_data"
INTERACTIONS_COLLECTION = "interactions"


def to_text(value):
    return str(value)

# Lấy dữ liệu và tiền xử lý dữ liệu
def load_interaction_records(db):
    records = {}

    orders = db.orders.find({"status": "completed"}, {"userId": 1, "items": 1})
    for order in orders:
        user_id = to_text(order["userId"])
        for item in order.get("items", []):
            comic_id = to_text(item.get("comicId"))
            quantity = float(item.get("quantity", 1))
            if not comic_id or not user_id:
                continue
            records[(user_id, comic_id)] = records.get((user_id, comic_id), 0.0) + quantity * 3.0

    favorites = db.favorites.find({}, {"userId": 1, "comicId": 1})
    for favorite in favorites:
        user_id = to_text(favorite["userId"])
        comic_id = to_text(favorite["comicId"])
        if not comic_id or not user_id:
            continue
        records[(user_id, comic_id)] = records.get((user_id, comic_id), 0.0) + 2.0

    carts = db.carts.find({"user": {"$exists": True, "$ne": None}}, {"user": 1, "items": 1})
    for cart in carts:
        user_id = to_text(cart.get("user"))
        if not user_id:
            continue
        for item in cart.get("items", []):
            comic_id = to_text(item.get("comicId"))
            if not comic_id:
                continue
            records[(user_id, comic_id)] = records.get((user_id, comic_id), 0.0) + 1.5

    reviews = db.reviews.find({"status": "approved"}, {"user": 1, "comic": 1, "rating": 1})
    for review in reviews:
        user_id = to_text(review["user"])
        comic_id = to_text(review["comic"])
        rating = float(review.get("rating", 0))
        if not comic_id or not user_id or rating <= 0:
            continue
        review_score = min(max(rating / 5.0 * 2.0, 0.2), 2.0)
        records[(user_id, comic_id)] = records.get((user_id, comic_id), 0.0) + review_score

    view_events = []
    if INTERACTIONS_COLLECTION in db.list_collection_names():
        view_events = db[INTERACTIONS_COLLECTION].find({"source": "view"}, {"userId": 1, "comicId": 1, "interactionScore": 1})
        for event in view_events:
            user_id = to_text(event["userId"])
            comic_id = to_text(event["comicId"])
            score = float(event.get("interactionScore", 0.0))
            if not comic_id or not user_id or score <= 0:
                continue
            records[(user_id, comic_id)] = records.get((user_id, comic_id), 0.0) + score

    data = [
        {"userId": user_id, "comicId": comic_id, "score": score}
        for (user_id, comic_id), score in records.items()
    ]

    return pd.DataFrame(data)


def save_interactions_collection(db, interaction_df):
    if interaction_df.empty:
        return

    db[INTERACTIONS_COLLECTION].delete_many({})
    payload = []

    for _, row in interaction_df.iterrows():
        payload.append(
            {
                "userId": row["userId"],
                "comicId": row["comicId"],
                "interactionScore": float(row["score"]),
                "sources": ["purchase", "favorite", "rating", "view"],
            },
        )

    if payload:
        db[INTERACTIONS_COLLECTION].insert_many(payload)


def build_maps(interaction_df, db):
    unique_users = sorted(interaction_df["userId"].unique())

    # lấy TẤT CẢ comics trong hệ thống (quan trọng)
    all_comics = db.comics.find({}, {"_id": 1})
    unique_items = sorted([str(c["_id"]) for c in all_comics])

    user_map = {user_id: idx for idx, user_id in enumerate(unique_users)}
    item_map = {item_id: idx for idx, item_id in enumerate(unique_items)}

    return user_map, item_map


def build_training_data(interaction_df, user_map, item_map, negative_ratio=2):
    interaction_df = interaction_df.copy()
    interaction_df["userIndex"] = interaction_df["userId"].map(user_map)
    interaction_df["itemIndex"] = interaction_df["comicId"].map(item_map)
    interaction_df["label"] = 1
    interaction_df["weight"] = interaction_df["score"]

    user_positive_items = {
        user_id: set(group["comicId"].tolist())
        for user_id, group in interaction_df.groupby("userId")
    }

    negative_samples = []
    all_items = list(item_map.keys())

    rng = np.random.default_rng(42)
    for user_id, positives in user_positive_items.items():
        negative_candidates = list(set(all_items) - positives)
        if not negative_candidates:
            continue

        num_negative = min(len(positives) * negative_ratio, len(negative_candidates))
        negative_items = rng.choice(negative_candidates, size=num_negative, replace=False)

        for item_id in negative_items:
            negative_samples.append(
                {
                    "userId": user_id,
                    "comicId": item_id,
                    "userIndex": user_map[user_id],
                    "itemIndex": item_map[item_id],
                    "label": 0,
                    "weight": 1.0,
                },
            )

    negative_df = pd.DataFrame(negative_samples)
    training_df = pd.concat([interaction_df, negative_df], ignore_index=True)
    training_df = training_df.sample(frac=1, random_state=42).reset_index(drop=True)
    return training_df


def split_training_data(training_df, validation_ratio=0.1):
    if training_df.empty:
        raise ValueError("Training dataset is empty.")

    training_df = training_df.sample(frac=1, random_state=42).reset_index(drop=True)

    val_size = int(len(training_df) * validation_ratio)

    train_df = training_df.iloc[val_size:]
    val_df = training_df.iloc[:val_size]

    return train_df, val_df


def save_json(data, path):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def ensure_model_dir():
    MODEL_DIR.mkdir(parents=True, exist_ok=True)


def main():
    parser = argparse.ArgumentParser(description="Train NCF recommendation model")
    parser.add_argument("--mongo-uri", default=DEFAULT_MONGO_URI)
    parser.add_argument("--db-name", default=DEFAULT_DB_NAME)
    parser.add_argument("--epochs", type=int, default=50)
    parser.add_argument("--batch-size", type=int, default=256)
    parser.add_argument("--negative-ratio", type=int, default=8)
    parser.add_argument("--save-interactions", action="store_true")
    args = parser.parse_args()

    client = MongoClient(args.mongo_uri)
    db = client[args.db_name]

    interaction_df = load_interaction_records(db)
    if interaction_df.empty:
        raise RuntimeError("No interaction records found. Please add user purchase/favorite/rating data.")

    if args.save_interactions:
        save_interactions_collection(db, interaction_df)
        print(f"Saved aggregated interactions to MongoDB collection '{INTERACTIONS_COLLECTION}'.")

    user_map, item_map = build_maps(interaction_df, db)
    training_df = build_training_data(interaction_df, user_map, item_map, args.negative_ratio)
    train_df, val_df = split_training_data(training_df, validation_ratio=0.1)

    ensure_model_dir()

    model = build_ncf(
        num_users=len(user_map),
        num_items=len(item_map),
        embedding_size=16,
        hidden_layers=(64, 32, 16, 8),
    )

    print(f"Training NCF model for {len(user_map)} users and {len(item_map)} comics")
    # Tư động thực hiện:
    # Forward Propagation → Loss Calculation → Backpropagation → Adam Optimization
    model.fit(
        [train_df["userIndex"].to_numpy(), train_df["itemIndex"].to_numpy()],
        train_df["label"].to_numpy(),
       validation_data=(
        [val_df["userIndex"].to_numpy(), val_df["itemIndex"].to_numpy()],
        val_df["label"].to_numpy(),
    ),
        sample_weight=train_df["weight"].to_numpy(),
        epochs=args.epochs,
        batch_size=args.batch_size,
        callbacks=[EarlyStopping(monitor="val_loss", patience=3, restore_best_weights=True)],
        verbose=1,
    )

    model.save(MODEL_DIR / "ncf_model.h5")
    save_json(user_map, MODEL_DIR / "user_map.json")
    save_json(item_map, MODEL_DIR / "item_map.json")

    # Save item embeddings for fast item-to-item similarity ranking
    item_embeddings = model.get_layer("item_embedding").get_weights()[0]
    np.save(MODEL_DIR / "item_embeddings.npy", item_embeddings)

    # Save reverse mapping from item index back to comicId
    item_index_map = [None] * len(item_map)
    for comic_id, idx in item_map.items():
        item_index_map[idx] = comic_id
    save_json(item_index_map, MODEL_DIR / "item_index_map.json")

    print("Model, embeddings, and metadata saved to:", MODEL_DIR)


if __name__ == "__main__":
    main()
