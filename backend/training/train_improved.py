from pathlib import Path
from ultralytics import YOLO
import yaml

BACKEND_DIR = Path(__file__).resolve().parents[1]
CONFIG_PATH = BACKEND_DIR / "training" / "data_improved.yaml"
BASE_MODEL = BACKEND_DIR / "models" / "ppe_best.pt"
OUTPUT_DIR = BACKEND_DIR / "training_runs"

def main():
    if not CONFIG_PATH.is_file():
        raise FileNotFoundError(f"Dataset config not found: {CONFIG_PATH}")
    if not BASE_MODEL.is_file():
        raise FileNotFoundError(f"Base model not found: {BASE_MODEL}")

    with CONFIG_PATH.open("r", encoding="utf-8-sig") as f:
        config = yaml.safe_load(f)

    dataset = Path(config["path"])
    for split in ("train", "val"):
        image_dir = dataset / config[split]
        if not image_dir.is_dir():
            raise FileNotFoundError(f"{split} images not found: {image_dir}")

    print("Dataset configuration:", CONFIG_PATH)
    print("Base model:", BASE_MODEL)
    print("Output directory:", OUTPUT_DIR)
    print("Device: CPU")
    print("This script uses a separate output directory.")
    print("Your original ppe_best.pt will not be overwritten.")

    model = YOLO(str(BASE_MODEL))
    model.train(
        data=str(CONFIG_PATH),
        epochs=3,
        imgsz=416,
        batch=4,
        device="cpu",
        workers=0,
        project=str(OUTPUT_DIR),
        name="ppe_trial",
        exist_ok=False,
        patience=3,
        plots=True,
    )

if __name__ == "__main__":
    main()
