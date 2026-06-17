import argparse
import json
import sys
from pathlib import Path

import numpy as np
from sklearn.metrics.pairwise import cosine_similarity

MODEL_DIR = Path(__file__).resolve().parent / "model_data"
ITEM_MAP_PATH = MODEL_DIR / "item_map.json"
ITEM_INDEX_MAP_PATH = MODEL_DIR / "item_index_map.json"
ITEM_EMBEDDINGS_PATH = MODEL_DIR / "item_embeddings.npy"


def load_json(path):
    with open(path, "r", encoding="utf-8") as file:
        return json.load(file)


def load_embeddings():
    return np.load(ITEM_EMBEDDINGS_PATH)


def build_reverse_map(item_index_map):
    return list(item_index_map)


def find_related_items(comic_id, item_map, item_index_map, embeddings, top_n=10):
    if comic_id not in item_map:
        return []

    item_idx = item_map[comic_id]
    if item_idx < 0 or item_idx >= embeddings.shape[0]:
        return []

    target_vector = embeddings[item_idx : item_idx + 1]
    similarities = cosine_similarity(target_vector, embeddings).flatten()
    similarities[item_idx] = -1.0

    top_indices = np.argsort(similarities)[::-1]
    related_ids = []
    for idx in top_indices:
        if len(related_ids) >= top_n:
            break
        comic = item_index_map[idx]
        if comic and comic != comic_id:
            related_ids.append(comic)

    return related_ids


def serve():
    item_map = load_json(ITEM_MAP_PATH)
    item_index_map = load_json(ITEM_INDEX_MAP_PATH)
    embeddings = load_embeddings()

    if embeddings.ndim != 2:
        raise ValueError("Loaded item_embeddings.npy must be a 2D array")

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
        comic_id = payload.get("comicId")
        top_n = int(payload.get("topN", 10))

        if not comic_id:
            sys.stdout.write(
                json.dumps({"requestId": request_id, "results": [], "error": "comicId is required"})
                + "\n"
            )
            sys.stdout.flush()
            continue

        try:
            results = find_related_items(comic_id, item_map, item_index_map, embeddings, top_n)
            sys.stdout.write(json.dumps({"requestId": request_id, "results": results}) + "\n")
            sys.stdout.flush()
        except Exception as err:
            sys.stdout.write(
                json.dumps({"requestId": request_id, "results": [], "error": str(err)}) + "\n"
            )
            sys.stdout.flush()


def main():
    parser = argparse.ArgumentParser(description="Predict related comics using item embeddings")
    parser.add_argument("--comic-id", dest="comic_id", help="Current comicId")
    parser.add_argument("--top", type=int, default=10, help="Number of similar comics to return")
    parser.add_argument("--serve", action="store_true", help="Run in persistent stdin serving mode")
    args = parser.parse_args()

    if args.serve:
        serve()
        return

    if not args.comic_id:
        print(json.dumps([]))
        return

    item_map = load_json(ITEM_MAP_PATH)
    item_index_map = load_json(ITEM_INDEX_MAP_PATH)
    embeddings = load_embeddings()

    results = find_related_items(args.comic_id, item_map, item_index_map, embeddings, args.top)
    print(json.dumps(results))


if __name__ == "__main__":
    main()
