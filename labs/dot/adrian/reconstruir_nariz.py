from pathlib import Path
from hashlib import sha256

root = Path(__file__).resolve().parent
name = "Studio-Adrian-Nariz-Continuo.html"
parts = root / "nariz-parts"
data = b"".join((parts / (name + ".part" + str(i))).read_bytes() for i in range(1, 4))
if len(data) != 5090935:
    raise SystemExit(f"Tamanho incorreto: {len(data)} bytes")
(root / name).write_bytes(data)
print(f"{name}: {len(data)} bytes, SHA-256 {sha256(data).hexdigest()}")
