FROM python:3.10-slim-bullseye

# 设置工作目录
WORKDIR /app

# 安装系统依赖
RUN apt-get update && apt-get install -y \
    tesseract-ocr \
    libtesseract-dev \
    libleptonica-dev \
    poppler-utils \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# 安装 Tesseract 语言包
RUN apt-get update && apt-get install -y \
    tesseract-ocr-eng \
    tesseract-ocr-chi-sim \
    && rm -rf /var/lib/apt/lists/*

# 首先复制 requirements.txt 以利用 Docker 缓存
COPY requirements.txt .

# 安装 Python 依赖
RUN pip install --no-cache-dir -U pip setuptools wheel && \
    pip install --no-cache-dir -r requirements.txt

# 复制整个项目
COPY . .

#i 安装本地包（如果存在）

# 设置 PYTHONPATH 确保能找到本地模块
ENV PYTHONPATH="/app:$PYTHONPATH"

# 暴露服务端口
EXPOSE 8000

# 设置OCR环境变量
ENV TESSDATA_PREFIX=/usr/share/tesseract-ocr/4.00/tessdata

# 启动命令
CMD ["python", "/app/examples/api_main.py"]
