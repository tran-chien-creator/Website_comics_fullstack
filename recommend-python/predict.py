import argparse
import json
import sys
from pathlib import Path

import numpy as np
import tensorflow as tf
from bson import ObjectId
from pymongo import MongoClient

MODEL_DIR = Path(__file__).resolve().parent / "model_data"
DEFAULT_MONGO_URI = "mongodb://localhost:27017"
DEFAULT_DB_NAME = "website_comics"
MODEL_PATH = MODEL_DIR / "ncf_model.h5"
USER_MAP_PATH = MODEL_DIR / "user_map.json"
ITEM_INDEX_MAP_PATH = MODEL_DIR / "item_index_map.json"


def load_json(path):
    with open(path, "r", encoding="utf-8") as file:
        return json.load(file)


def load_model():
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"NCF model not found at {MODEL_PATH}. Run train.py to generate it."
        )
    return tf.keras.models.load_model(MODEL_PATH)


def load_comic_name_map(
    comic_ids,
    mongo_uri=DEFAULT_MONGO_URI,
    db_name=DEFAULT_DB_NAME,
):
    """Map comicId (string) → tên truyện trong MongoDB."""
    if not comic_ids:
        return {}

    object_ids = []
    for comic_id in comic_ids:
        try:
            object_ids.append(ObjectId(str(comic_id)))
        except Exception:
            continue

    if not object_ids:
        return {}

    client = MongoClient(mongo_uri, serverSelectionTimeoutMS=3000)
    try:
        db = client[db_name]
        comics = db.comics.find(
            {"_id": {"$in": object_ids}},
            {"name": 1},
        )
        return {
            str(comic["_id"]): comic.get("name") or "Chưa có tên"
            for comic in comics
        }
    finally:
        client.close()


def predict_for_user(
    user_id,
    user_map,
    item_index_map,
    model,
    top_n=10,
    exclude_comic_ids=None,
):
    if user_id not in user_map:
        return []

    exclude = {str(comic_id) for comic_id in (exclude_comic_ids or [])}
    user_idx = int(user_map[user_id])
    num_items = len(item_index_map)
    if num_items == 0:
        return []

    user_indices = np.full(num_items, user_idx, dtype=np.int32)
    item_indices = np.arange(num_items, dtype=np.int32)

    scores = model.predict(
        [user_indices, item_indices],
        batch_size=256,
        verbose=0,
    ).flatten()

    ranked_indices = np.argsort(scores)[::-1]
    fetch_limit = min(num_items, max(top_n * 3, 50))

    results = []
    for idx in ranked_indices[:fetch_limit]:
        comic_id = item_index_map[int(idx)]
        if not comic_id or str(comic_id) in exclude:
            continue
        results.append((str(comic_id), float(scores[idx])))
        if len(results) >= top_n:
            break

    return results


def serve():
    user_map = load_json(USER_MAP_PATH)
    item_index_map = load_json(ITEM_INDEX_MAP_PATH)
    model = load_model()

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue

        try:
            payload = json.loads(line)
        except json.JSONDecodeError:
            sys.stdout.write(json.dumps({"error": "Invalid JSON request"}) + "\n")
            sys.stdout.flush()
            continue

        request_id = payload.get("requestId")
        user_id = payload.get("userId")
        top_n = int(payload.get("topN", 10))
        exclude_comic_ids = payload.get("excludeComicIds") or []

        if not user_id:
            sys.stdout.write(
                json.dumps(
                    {
                        "requestId": request_id,
                        "results": [],
                        "error": "userId is required",
                    }
                )
                + "\n"
            )
            sys.stdout.flush()
            continue

        try:
            results = predict_for_user(
                str(user_id),
                user_map,
                item_index_map,
                model,
                top_n=top_n,
                exclude_comic_ids=exclude_comic_ids,
            )
            comic_ids = [comic_id for comic_id, _ in results]
            sys.stdout.write(
                json.dumps({"requestId": request_id, "results": comic_ids}) + "\n"
            )
            sys.stdout.flush()
        except Exception as err:
            sys.stdout.write(
                json.dumps(
                    {"requestId": request_id, "results": [], "error": str(err)}
                )
                + "\n"
            )
            sys.stdout.flush()


def main():
    parser = argparse.ArgumentParser(
        description="Predict comic recommendations for a user using NCF"
    )
    parser.add_argument("--user-id", dest="user_id", help="User ID")
    parser.add_argument("--top", type=int, default=20, help="Number of comics to recommend")
    parser.add_argument(
        "--exclude",
        nargs="*",
        default=[],
        help="Comic IDs to exclude from results",
    )
    parser.add_argument("--json", action="store_true", help="Output JSON array to stdout")
    parser.add_argument("--serve", action="store_true", help="Run in persistent stdin serving mode")
    parser.add_argument("--mongo-uri", default=DEFAULT_MONGO_URI, help="MongoDB URI")
    parser.add_argument("--db-name", default=DEFAULT_DB_NAME, help="MongoDB database name")
    args = parser.parse_args()

    if args.serve:
        serve()
        return

    if not args.user_id:
        print(json.dumps([]))
        return

    try:
        user_map = load_json(USER_MAP_PATH)
        item_index_map = load_json(ITEM_INDEX_MAP_PATH)
        model = load_model()
        results = predict_for_user(
            args.user_id,
            user_map,
            item_index_map,
            model,
            top_n=args.top,
            exclude_comic_ids=args.exclude,
        )

        comic_ids = [comic_id for comic_id, _ in results]
        try:
            name_map = load_comic_name_map(
                comic_ids,
                mongo_uri=args.mongo_uri,
                db_name=args.db_name,
            )
        except Exception as err:
            print(f"Không kết nối MongoDB để lấy tên truyện: {err}", file=sys.stderr)
            name_map = {}

        if args.json:
            print(
                json.dumps(
                    [
                        {
                            "comicId": comic_id,
                            "name": name_map.get(comic_id, comic_id),
                            "score": round(score, 4),
                        }
                        for comic_id, score in results
                    ],
                    ensure_ascii=False,
                )
            )
            return

        print("\n==============================")
        print(f"RECOMMENDATION FOR USER: {args.user_id}")
        print("==============================")
        for i, (comic_id, score) in enumerate(results, 1):
            comic_name = name_map.get(comic_id, comic_id)
            print(f"{i}. {comic_name} | score={score:.4f}")
            if comic_name != comic_id:
                print(f"    id: {comic_id}")
    except FileNotFoundError as err:
        print(str(err), file=sys.stderr)
        print(json.dumps([]))
    except Exception as err:
        print(str(err), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
