import io
from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from ultralytics import YOLO

app = FastAPI(title="SDC Smart Agri AI API")

# Bật CORS để ứng dụng ReactJS ở bước sau có thể gọi tới mà không bị chặn
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Tải mô hình AI YOLOv8 chuyên phân loại hình ảnh (Classification)
# Hệ thống sẽ tự động tải file mẫu này từ internet về trong lần chạy đầu tiên
model = YOLO("yolov8n-cls.pt") 

@app.get("/")
def index():
    return {"status": "Hệ thống AI Khảo sát bệnh cây trồng đang hoạt động!"}

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    try:
        # Đọc dữ liệu ảnh do người dùng gửi lên
        image_bytes = await file.read()
        image = Image.open(io.BytesIO(image_bytes))

        # Đưa ảnh vào mô hình YOLOv8 để dự đoán
        results = model(image)
        result = results[0]
        
        # Lấy thông tin class có tỷ lệ chính xác cao nhất
        probs = result.probs
        top1_idx = probs.top1
        top1_conf = float(probs.top1conf)
        top1_name = result.names[top1_idx]

        # Từ điển giả lập phác đồ điều trị phục vụ demo
        treatment_map = {
            "apple": "Lá táo khỏe mạnh. Duy trì chế độ tưới nước điều độ.",
            "tomato": "Lá cà chua bình thường. Theo dõi sát sao chu kỳ bón phân.",
            "healthy": "Cây phát triển tốt, không phát hiện dấu hiệu bệnh lý.",
        }

        return {
            "success": True,
            "disease_name": top1_name,
            "confidence": f"{top1_conf * 100:.2f}%",
            "suggestion": treatment_map.get(top1_name, "Hệ thống ghi nhận dấu hiệu bất thường. Khuyến nghị phun thuốc phòng ngừa nấm sinh học.")
        }
    except Exception as e:
        return {"success": False, "error": str(e)}