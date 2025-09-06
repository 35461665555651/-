# 中医临床妇科辅助诊疗系统 - OCR服务

这是一个基于FastAPI的Python服务，用于处理图片上传和OCR文字识别，为中医临床妇科辅助诊疗系统提供图像分析功能。

## 功能特点

- 图片上传与OCR文字识别
- 简单的医疗文本分析
- 与前端React应用集成
- CORS支持
- 聊天接口（可扩展为接入医疗LLM）

## 安装步骤

### 1. 安装Python依赖

确保已安装Python 3.8+，然后安装依赖：

```
pip install -r requirements.txt
```

### 2. 安装Tesseract OCR引擎

#### Windows:
1. 下载并安装 [Tesseract-OCR 5.x for Windows](https://github.com/UB-Mannheim/tesseract/wiki)
2. **安装时请勾选"添加到系统PATH"选项**
3. 安装完成后，打开 `server.py` 文件，确认Tesseract路径设置正确：
   ```python
   pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
   ```
   如果安装在其他位置，请修改为实际路径

#### Linux:
```
sudo apt update
sudo apt install -y tesseract-ocr
sudo apt install -y tesseract-ocr-chi-sim  # 中文简体语言包
```

#### macOS:
```
brew install tesseract
brew install tesseract-lang  # 包含多种语言
```

### 3. 安装中文语言包（如Windows未自动安装）

1. 下载中文简体语言包 [`chi_sim.traineddata`](https://github.com/tesseract-ocr/tessdata/blob/main/chi_sim.traineddata)
2. 将语言包放入Tesseract的tessdata目录
   - Windows通常是 `C:\Program Files\Tesseract-OCR\tessdata\`
   - Linux通常是 `/usr/share/tesseract-ocr/4.00/tessdata/`
   - macOS通常是 `/usr/local/share/tessdata/`

### 4. 验证Tesseract安装

在命令行运行以下命令检查Tesseract是否正确安装：

```
tesseract --version
```

如果显示版本信息，说明安装成功。

## 运行服务

执行以下命令启动服务：

```
python server.py
```

服务将在 http://127.0.0.1:8000 启动。

## API接口

### 1. 图片分析

**URL:** `/analyze-image`
**方法:** POST
**参数:** 
- `image`: 图片文件

**响应:**
```json
{
  "success": true,
  "result": "OCR识别的文本内容",
  "diagnosis": "基于OCR文本的简单分析",
  "timestamp": "2023-06-01T12:34:56.789Z"
}
```

### 2. 聊天接口

**URL:** `/chat`
**方法:** POST
**Body:**
```json
{
  "prompt": "用户问题",
  "history": [
    {"role": "user", "content": "历史问题1"},
    {"role": "assistant", "content": "历史回答1"}
  ]
}
```

**响应:**
```json
{
  "response": "AI回复的内容"
}
```

## 常见问题排查

### 1. "tesseract is not installed or it's not in your PATH" 错误
- 确认Tesseract已安装
- 检查系统环境变量PATH是否包含Tesseract目录
- 在代码中显式指定Tesseract路径
- 重启终端/命令提示符后再运行程序

### 2. 中文识别不准确
- 确认已安装中文语言包`chi_sim.traineddata`
- 检查图片质量，提高清晰度
- 调整图像预处理参数

### 3. 服务启动失败
- 检查端口8000是否被占用
- 确保已安装所有必要的Python依赖
- 查看日志了解具体错误原因

## 与前端集成

前端React应用通过以下方式调用此服务：

```javascript
const response = await fetch(
    "http://127.0.0.1:8000/analyze-image",
    {
        method: "POST",
        body: formData, // formData包含图片文件
    }
);
```

## 注意事项

1. 此服务仅用于演示，实际部署时需要进行安全加固
2. OCR识别质量取决于图片质量和Tesseract引擎的性能
3. 医疗文本分析功能是简单的关键词匹配，实际应用中应使用专业的NLP模型 