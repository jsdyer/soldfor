"""Re-create a pinned release. Network access is optional with --cache."""
from pathlib import Path
import argparse
import hashlib
import json
import csv
import io
import re
from collections import defaultdict
import urllib.request

ROOT = Path(__file__).resolve().parents[1]


def read_source(item, cache):
    if cache:
        content = (cache / item['file']).read_bytes()
    else:
        with urllib.request.urlopen(item['url'], timeout=90) as response:
            content = response.read(50_000_000)
    if hashlib.sha256(content).hexdigest() != item['sha256']:
        raise ValueError(f"Changed source. Review the edition and checksum for {item['url']}")
    return content



def dump(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n")
    temp.replace(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    manifest = json.loads((ROOT / "sources.json").read_text())
    sources = manifest["sources"]
    if not sources or len({s["file"] for s in sources}) != len(sources):
        raise ValueError("Supply distinct releases")
    data, parts = prepare(sources, args.cache)
    data["edition"] = manifest["edition"]
    for name, part in parts.items():
        dump(args.output.parent / name, part)
    dump(args.output, data)


def safe_label(value):
    # Free-text fields occasionally include contact details, even in titles.
    value = " ".join(value.split())
    if re.search(r"@|(?<!\d)(?:\+?1[ .-]?)?\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}(?!\d)", value):
        return "Text withheld"
    return value


def sales(raw, item):
    from zipfile import ZipFile
    from datetime import date
    from decimal import Decimal
    csv.field_size_limit(1_000_000)
    with ZipFile(io.BytesIO(raw)) as z:
        files = [m for m in z.namelist() if m.lower().endswith(".csv") and "/" not in m]
        if len(files) != 1:
            raise ValueError("Review ZIP contents")
        with io.TextIOWrapper(z.open(files[0]), encoding="utf-8-sig", newline="") as f:
            reader = csv.reader(f, strict=True)
            header = next(reader)
            keys = ["Sales-cntrct-id_Id-vente_cntrt", "Closing-dt_Date-frmtr",
                    "Asst-Province_Province-bien_eng", "Asst-City_Ville-bien_eng",
                    "Lot-desc_Desc-article_eng", "Min_bid_amt-Mnt-mnml-smssnn", "Sold-amt_Mnt-vendu"]
            if any(header.count(k) != 1 for k in keys):
                raise ValueError("Review changed auction fields")
            indices = [header.index(k) for k in keys]
            total = 0
            for number, row in enumerate(reader, 2):
                if len(row) != len(header):
                    raise ValueError(f"Review record {number}")
                key, day, prov, town, name, bid, amount = [row[i].strip() for i in indices]
                if not key or not prov or not name or not all(Decimal(v).is_finite() for v in (bid, amount)):
                    raise ValueError(f"Review lot {number}")
                day = date.fromisoformat(day).isoformat()
                total += 1
                yield number, (key, day, prov, safe_label(town), safe_label(name), bid, amount)
            if total != item["count"]:
                raise ValueError("Reconcile sale row count")


def group(inputs):
    seen = defaultdict(list)
    versions = defaultdict(set)
    for idx, iterator in enumerate(inputs):
        for number, row in iterator:
            seen[row].append([idx, number])
            versions[row[0]].add(row)
    years = defaultdict(list)
    for row, refs in seen.items():
        years[row[1][:4]].append([*row, refs, len(versions[row[0]]) > 1])
    return years, len(versions)


def prepare(items, cache):
    years, ids = group(sales(read_source(s, cache), s) for s in items)
    parts = {f"sales/{y}.json": sorted(rows, key=lambda r: r[1], reverse=True)
             for y, rows in years.items()}
    config = json.loads((ROOT / "web/presets.json").read_text())
    by_key = {row[0]: row for rows in years.values() for row in rows if not row[-1]}
    examples = {key: by_key[key] for pair in config["rounds"] for key, art in pair}
    if any(len(pair) != 2 or examples[pair[0][0]][6] == examples[pair[1][0]][6] for pair in config["rounds"]):
        raise ValueError("Use distinct sale amounts for a pair")
    return dict(count=len(by_key) + sum(r[-1] for rows in years.values() for r in rows),
                ids=ids, raw=sum(s["count"] for s in items), sources=items,
                years={y: len(v) for y, v in years.items()}, examples=examples), parts


if __name__ == "__main__":
    main()
