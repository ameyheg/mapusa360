#!/usr/bin/env python3
"""Optional helper to verify all Mapusa Alive assets and generate a quick manifest."""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
total_bytes = 0
files = []
for dirpath, _, filenames in os.walk(ROOT):
    for fn in sorted(filenames):
        if fn.startswith("."):
            continue
        full = os.path.join(dirpath, fn)
        rel = os.path.relpath(full, ROOT)
        sz = os.path.getsize(full)
        total_bytes += sz
        files.append({"path": rel, "bytes": sz})

manifest = {"name": "Mapusa Alive", "total_files": len(files), "total_mb": round(total_bytes / 1e6, 2), "files": files}
with open(os.path.join(ROOT, "manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)
print(f"Mapusa Alive manifest: {manifest['total_files']} files, {manifest['total_mb']} MB")
