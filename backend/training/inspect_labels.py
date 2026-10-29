from pathlib import Path
from collections import Counter

label_dir = Path("datasets/construction-ppe/labels/train")
names = {
    0: "helmet",
    1: "gloves",
    2: "vest",
    3: "boots",
    4: "goggles",
    5: "none",
    6: "Person",
    7: "no_helmet",
    8: "no_goggle",
    9: "no_gloves",
    10: "no_boots",
}

counts = Counter()
invalid_lines = []
empty_files = 0
label_files = list(label_dir.glob("*.txt"))

for file in label_files:
    lines = file.read_text(encoding="utf-8-sig").splitlines()
    valid_lines = [line.strip() for line in lines if line.strip()]

    if not valid_lines:
        empty_files += 1

    for line_number, line in enumerate(lines, start=1):
        if not line.strip():
            continue
        parts = line.split()
        try:
            class_id = int(parts[0])
            if class_id not in names or len(parts) != 5:
                raise ValueError("unexpected class ID or field count")
            coords = [float(v) for v in parts[1:]]
            if not all(0 <= v <= 1 for v in coords):
                raise ValueError("coordinates outside 0-1")
            counts[class_id] += 1
        except ValueError as exc:
            invalid_lines.append(f"{file.name}:{line_number}: {exc}")

print(f"Label files: {len(label_files)}")
print(f"Empty label files: {empty_files}")
print("\nObject counts by class:")
for class_id, name in names.items():
    print(f"{class_id:2} {name:12} {counts[class_id]:6}")

print(f"\nInvalid label lines: {len(invalid_lines)}")
for item in invalid_lines[:20]:
    print(item)
