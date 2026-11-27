"""Create a deterministic public source archive; exclude deps and built archives."""
from pathlib import Path
import hashlib, io, json, os, subprocess, tempfile, zipfile

P = Path(__file__).resolve().parents[1]
D = P / "dist"
version = json.loads((P / "manifest.json").read_text())["version"]
prefix = "verbiome-v" + version.replace(".", "") + "-source/"
excluded_parts = {".git", "node_modules", "dist", "delivery", "test-results", "__pycache__"}

files = sorted(
    path for path in P.rglob("*")
    if path.is_file()
    and not any(part in excluded_parts for part in path.relative_to(P).parts)
    and path.suffix != ".pyc"
)
relative = [path.relative_to(P).as_posix() for path in files]
assert files and "manifest.json" in relative and "package-lock.json" in relative
assert "README.md" in relative and "LICENSE" in relative
assert "tests/functional.cjs" in relative and "nlp-source/package-lock.json" in relative
assert all(name.isascii() and ".." not in Path(name).parts for name in relative)

stamp = (2026, 1, 1, 0, 0, 0)
buffer = io.BytesIO()
with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6, allowZip64=False) as archive:
    for path, name in zip(files, relative):
        info = zipfile.ZipInfo(prefix + name, stamp)
        info.create_system = 0
        info.external_attr = 0x20
        info.compress_type = zipfile.ZIP_DEFLATED
        archive.writestr(info, path.read_bytes(), compresslevel=6)

payload = buffer.getvalue()
with zipfile.ZipFile(io.BytesIO(payload)) as archive:
    assert archive.testzip() is None
    assert all(item.extract_version <= 20 for item in archive.infolist())

name = f"Verbiome_V{version}_GitHub_Source.zip"
target = D / name
pending = target.with_suffix(".zip.part")
with pending.open("wb") as output:
    for offset in range(0, len(payload), 1024 * 1024):
        output.write(payload[offset:offset + 1024 * 1024])
    output.flush()
    os.fsync(output.fileno())
os.replace(pending, target)

with tempfile.TemporaryDirectory(prefix="verbiome-handoff-") as tmp:
    result = subprocess.run(["unzip", "-q", str(target), "-d", tmp], capture_output=True, text=True)
    assert result.returncode == 0, result.stderr
    root = Path(tmp) / prefix.rstrip("/")
    extracted = sorted(path.relative_to(root).as_posix() for path in root.rglob("*") if path.is_file())
    assert extracted == sorted(relative)
    for path, rel in zip(files, relative):
        assert (root / rel).read_bytes() == path.read_bytes(), rel

receipt = {
    "file": name,
    "bytes": len(payload),
    "sha256": hashlib.sha256(payload).hexdigest(),
    "extracted_files": len(files),
    "all_bytes_match": True,
    "excluded": sorted(excluded_parts),
}
(D / "SOURCE_PACKAGE_VERIFICATION.json").write_text(json.dumps(receipt, indent=2) + "\n")
hash_file = D / "SHA256.txt"
hash_lines = [line for line in hash_file.read_text().splitlines() if not line.endswith("  " + name)]
hash_file.write_text("\n".join(hash_lines + [receipt["sha256"] + "  " + name]) + "\n")
assert hashlib.sha256(target.read_bytes()).hexdigest() == receipt["sha256"]
print(json.dumps(receipt))
