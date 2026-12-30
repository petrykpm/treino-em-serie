#!/usr/bin/env python3
"""Traduz as instruções do catálogo aos poucos (veja `--help`).

  next  <free-exercise-db> <n> <saida.json>   separa os próximos n exercícios pendentes (mais usados primeiro)
  merge <traduzido.json>                      junta {id: [passos]} em src/data/catalog-instructions.json
  status <free-exercise-db>                   mostra quantos faltam
"""
import json, re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "src/data/catalog-instructions.json"
CATALOG = (ROOT / "src/data/catalog.ts").read_text()


def load_done():
    return json.loads(DATA.read_text()) if DATA.exists() else {}


def pending(src):
    done = load_done()
    items = json.load(open(pathlib.Path(src) / "dist/exercises.json"))
    items = [e for e in items if e["instructions"] and f'"{e["id"]}"' in CATALOG and e["id"] not in done]
    common = {"barbell", "dumbbell", "cable", "machine", "body only", "e-z curl bar"}
    items.sort(key=lambda e: (e["equipment"] not in common, e["category"] not in ("strength", "powerlifting"), e["level"] != "beginner"))
    return items


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "--help"
    if cmd == "next":
        n = int(sys.argv[3])
        rows = [{"id": e["id"], "name": e["name"], "instructions": e["instructions"]} for e in pending(sys.argv[2])[:n]]
        json.dump(rows, open(sys.argv[4], "w"), ensure_ascii=False)
        print(f"{len(rows)} separados")
    elif cmd == "merge":
        new = json.load(open(sys.argv[2]))
        done = load_done()
        ok = {k: v for k, v in new.items() if isinstance(v, list) and 2 <= len(v) <= 8 and all(isinstance(s, str) and 5 < len(s) <= 400 for s in v)}
        done.update(ok)
        DATA.write_text(json.dumps(dict(sorted(done.items())), ensure_ascii=False, indent=0) + "\n")
        print(f"{len(ok)} de {len(new)} aceitos; total {len(done)}")
    elif cmd == "status":
        print(f"feitos {len(load_done())}, pendentes {len(pending(sys.argv[2]))}")
    else:
        print(__doc__)


main()
