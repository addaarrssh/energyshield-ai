import json
from functools import lru_cache
from pathlib import Path


DATA_DIR = Path(__file__).resolve().parents[1] / "data"


@lru_cache(maxsize=None)
def load_json(filename: str):
    with (DATA_DIR / filename).open(encoding="utf-8") as handle:
        return json.load(handle)


def network_data():
    return load_json("network.json")


def evidence_data():
    return load_json("sources.json")


def signals_data():
    return load_json("signals.json")
