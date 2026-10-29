from pathlib import Path
from collections import Counter

label_dir = Path("datasets/construction-ppe/labels/val")
names = {
    0: "helmet", 1: "gloves", 2: "vest", 3: "boots",
    4: "goggles", 5: "none", 6: "Person",
    7: "no_helmet", 8: "no_goggle",
    9: "no_gloves", 10: "no_boots",
}

counts = Counter()
for file in label_dir.glob("*.txt"):
    for line in file.read_text(encoding="utf-8-sig").splitlines():
        parts = line.split()
        if parts:
            try:
                class_id = int(parts[0])
                if class_id in names:
                    counts[class_id] += 1
            except ValueError:
                pass

print("Validation object counts:")
for class_id, name in names.items():
    print(f"{name:12} {counts[class_id]:5}")
