from pathlib import Path

from ultralytics import YOLO


MODEL_PATH = (
    Path(__file__).resolve().parents[2]
    / "models"
    / "ppe_best.pt"
)


class PPEDetector:
    def __init__(self, model_path: Path = MODEL_PATH):
        if not model_path.is_file():
            raise FileNotFoundError(
                f"PPE model not found: {model_path}"
            )

        self.model = YOLO(str(model_path))

    def detect(self, image_path: str, confidence: float = 0.25):
        results = self.model.predict(
            source=image_path,
            conf=confidence,
            verbose=False,
        )

        detections = []

        for result in results:
            names = result.names

            if result.boxes is None:
                continue

            for box in result.boxes:
                class_id = int(box.cls[0].item())

                detections.append({
                    "class_id": class_id,
                    "class_name": names[class_id],
                    "confidence": round(
                        float(box.conf[0].item()), 4
                    ),
                    "bbox": [
                        round(float(value), 2)
                        for value in box.xyxy[0].tolist()
                    ],
                })

        return {
            "model": "buildsure-ppe",
            "image": Path(image_path).name,
            "count": len(detections),
            "detections": detections,
        }


detector = PPEDetector()
