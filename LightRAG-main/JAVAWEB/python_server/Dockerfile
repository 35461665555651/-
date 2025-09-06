FROM python:3.10-slim

# 设置环境变量
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    TESSDATA_PREFIX=/usr/share/tesseract-ocr/4.00/tessdata

# 安装系统依赖和Tesseract OCR
RUN apt-get update && apt-get install -y --no-install-recommends \
    # Tesseract OCR 主程序及语言包
    tesseract-ocr \
    tesseract-ocr-eng \
    tesseract-ocr-chi-sim \
    # OpenCV 依赖
    libgl1 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    # Pillow 依赖
    libjpeg-dev \
    zlib1g-dev \
    # 清理缓存
    && rm -rf /var/lib/apt/lists/*

# 设置工作目录
WORKDIR /app

# 复制应用文件
COPY . .


RUN ls -l && echo "确保 server.py 存在" && [ -f "server.py" ]

# 安装Python依赖
RUN pip install --no-cache-dir \
    fastapi \
    uvicorn \
    python-multipart \
    pillow \
    pytesseract \
    opencv-python-headless \
    numpy \
    requests \
    pydantic \
    python-dateutil

# 暴露应用端口
EXPOSE 5000

# 启动命令
CMD ["python", "/app/server.py"]
