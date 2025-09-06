from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import os
import shutil
import uuid
import base64
import hashlib
import time
from datetime import datetime
import logging
from PIL import Image
import pytesseract
import numpy as np
import cv2
from pydantic import BaseModel
from typing import List, Optional
import json
import requests
import traceback
import sys

# 配置日志记录
logging.basicConfig(
    level=logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout)  # 输出到标准输出
    ]
)
logger = logging.getLogger(__name__)

# 全局异常处理函数
def log_exception(exc_type, exc_value, exc_traceback):
    logger.error("Uncaught exception", exc_info=(exc_type, exc_value, exc_traceback))

# 设置未捕获异常的处理器
sys.excepthook = log_exception

# 石榴AI OCR API配置
OCR_API_URL = "http://ocr-api.shiliuai.com/api/advanced_general_ocr/v1"  # 使用HTTP而非HTTPS
OCR_APP_KEY = "2363994557"
OCR_APP_SECRET = "lmLfes48KMB0E5hgFwIUQZ1qP9GbzxLp"

# 图片转base64函数
def get_base64(file_path):
    with open(file_path, 'rb') as f:
        data = f.read()
    b64 = base64.b64encode(data).decode('utf8')
    return b64

# 重新实现MD5加密函数
def md5(s):
    """
    按照API要求计算MD5值
    """
    # 与示例代码完全一致
    if isinstance(s, str):
        return hashlib.md5(s.encode("utf8")).hexdigest()
    else:
        return hashlib.md5(s).hexdigest()

# 调用石榴AI OCR API函数
def call_ocr_api(image_path):
    """
    调用石榴AI OCR API识别图像
    """
    try:
        # 设置API参数
        app_key = OCR_APP_KEY
        app_secret = OCR_APP_SECRET
        
        # 使用精确的毫秒时间戳，先转整数再转字符串
        t = str(int(time.time() * 1000))
        
        # 新的签名格式：使用&分隔
        s = "%s&%s&%s" % (app_key, t, app_secret)
        
        logger.debug(f"原始签名字符串: {s}")
        
        # 计算签名
        sign = md5(s)
        logger.debug(f"计算的MD5签名: {sign}")
        
        # 设置请求头
        headers = {
            'x-ca-key': app_key,
            'x-ca-timestamp': t,
            'x-ca-signature': sign,
            "Content-Type": "application/json"
        }
        
        # 图片转base64
        b64 = get_base64(image_path)
        
        # 构建请求数据
        data = {
            "file_base64": b64,
            "mode": "async"
        }
        
        # 发送初始请求
        logger.info("发送OCR API请求...")
        logger.debug(f"OCR请求URL: {OCR_API_URL}")
        logger.debug(f"OCR请求头: {headers}")
        logger.debug(f"OCR请求体大小: {len(json.dumps(data))} 字节")
        
        # 配置请求会话
        session = requests.Session()
        session.mount('http://', requests.adapters.HTTPAdapter(max_retries=3))
        session.mount('https://', requests.adapters.HTTPAdapter(max_retries=3))
        
        # 禁用系统环境变量中的代理
        proxies = {
            'http': None,
            'https': None
        }
        
        # 发送请求，增加超时设置和重试机制
        try:
            # 直接连接，不使用代理
            response = session.post(
                url=OCR_API_URL,
                headers=headers,
                json=data,
                verify=False,
                timeout=30,
                proxies=proxies
            )
        except requests.exceptions.SSLError as ssl_err:
            logger.warning(f"SSL错误，尝试使用HTTP: {ssl_err}")
            # 如果原始URL是HTTPS，尝试HTTP
            http_url = OCR_API_URL.replace("https://", "http://")
            response = session.post(
                url=http_url,
                headers=headers,
                json=data,
                timeout=30,
                proxies=proxies
            )
        
        logger.debug(f"OCR响应状态码: {response.status_code}")
        logger.debug(f"OCR响应头: {response.headers}")
        logger.debug(f"OCR响应内容: {response.content[:200]}...")
        
        # 检查响应状态码
        if response.status_code != 200:
            logger.error(f"API返回错误状态码: {response.status_code}")
            return f"OCR识别失败: API服务器返回错误状态码 {response.status_code}", None
            
        # 检查响应内容是否为空
        if not response.content or len(response.content.strip()) == 0:
            logger.error("API返回空响应")
            return "OCR识别失败: API服务器返回空响应", None
        
        # 解析JSON响应
        try:
            content = json.loads(response.content)
            logger.info(f"OCR API初始响应: {content}")
        except json.JSONDecodeError as e:
            logger.error(f"无法解析API响应JSON: {str(e)}")
            logger.error(f"原始响应内容: {response.content}")
            return f"OCR识别失败: 无法解析API响应 ({str(e)})", None

        # 检查API响应
        code = content.get('code')
        if code == 401:
            error_msg = content.get('msg', '未知错误')
            error_msg_cn = content.get('msg_cn', '未知错误')
            request_id = content.get('request_id', 'unknown')
            logger.error(f"API授权错误: {error_msg}, {error_msg_cn}, 请求ID: {request_id}")
            logger.error(f"请检查: 1.APP_KEY和APP_SECRET是否正确 2.签名计算是否正确 3.时间戳格式是否正确")
            return f"OCR识别失败: {error_msg_cn}", None
            
        success = content.get('success')
        file_id = content.get('file_id')
        
        if not success:
            error_msg = content.get('msg', '未知错误')
            logger.error(f"OCR API调用失败: {error_msg}")
            return f"OCR识别失败: {error_msg}", None
            
        if success:
            # 获取异步结果
            data = content.get('data')
            wait_time = data.get("wait_time")
            logger.info(f"OCR任务创建成功，等待 {wait_time} 秒...")
            time.sleep(wait_time)
            
            # 轮询获取结果
            max_retries = 5
            retries = 0
            while retries < max_retries:
                # 更新签名 - 与初始请求一致
                t = str(int(time.time() * 1000))
                s = "%s&%s&%s" % (app_key, t, app_secret)
                sign = md5(s)
                logger.debug(f"轮询签名字符串: {s}")
                logger.debug(f"轮询MD5签名: {sign}")
                
                headers = {
                    'x-ca-key': app_key,
                    'x-ca-timestamp': t,
                    'x-ca-signature': sign,
                    "Content-Type": "application/json"
                }
                
                # 记录轮询请求签名信息
                logger.info(f"OCR API轮询请求: file_id={file_id}")
                
                # 查询结果
                poll_data = {"file_id": file_id}
                try:
                    response = session.post(
                        url=OCR_API_URL,
                        headers=headers,
                        json=poll_data,
                        verify=False,
                        timeout=30,
                        proxies=proxies
                    )
                except requests.exceptions.SSLError:
                    http_url = OCR_API_URL.replace("https://", "http://")
                    response = session.post(
                        url=http_url,
                        headers=headers,
                        json=poll_data,
                        timeout=30,
                        proxies=proxies
                    )
                
                # 检查响应状态码
                if response.status_code != 200:
                    logger.error(f"轮询API返回错误状态码: {response.status_code}")
                    retries += 1
                    time.sleep(2)
                    continue
                    
                # 检查响应内容是否为空
                if not response.content or len(response.content.strip()) == 0:
                    logger.error("轮询API返回空响应")
                    retries += 1
                    time.sleep(2)
                    continue
                
                # 解析JSON响应
                try:
                    content = json.loads(response.content)
                    logger.info(f"OCR API轮询响应: {content}")
                except json.JSONDecodeError as e:
                    logger.error(f"无法解析轮询API响应JSON: {str(e)}")
                    logger.error(f"原始轮询响应内容: {response.content}")
                    retries += 1
                    time.sleep(2)
                    continue
                
                data = content.get('data')
                if not data:
                    logger.error(f"轮询响应中没有data字段: {content}")
                    retries += 1
                    time.sleep(2)
                    continue
                    
                status = data.get("status")
                wait_time = data.get("wait_time", 2)
                
                if status == 2:  # 完成
                    logger.info("OCR识别完成")
                    # 提取结果文本
                    result_text = ""
                    
                    # 详细记录返回数据结构，帮助调试
                    logger.info(f"OCR API返回数据结构: {list(data.keys())}")
                    
                    # 解析API返回的新格式 - 包含pages数组
                    if "pages" in data:
                        pages = data.get("pages", [])
                        logger.info(f"找到{len(pages)}个页面")
                        
                        for page_idx, page in enumerate(pages):
                            # 记录页面尺寸
                            width = page.get("width", 0)
                            height = page.get("height", 0)
                            logger.info(f"页面 {page_idx+1} 尺寸: {width}x{height}")
                            
                            # 处理文本行
                            lines = page.get("lines", [])
                            logger.info(f"页面 {page_idx+1} 包含{len(lines)}行文本")
                            
                            for i, line in enumerate(lines):
                                if "text" in line:
                                    # 获取文本内容
                                    text = line["text"]
                                    # 获取置信度
                                    prob = line.get("prob", 0)
                                    # 获取坐标点（如果存在）
                                    keypoints = line.get("keypoints", [])
                                    
                                    # 添加到结果文本
                                    result_text += text + "\n"
                                    
                                    # 记录调试信息
                                    logger.info(f"页面 {page_idx+1}, 行 {i+1}: 文本='{text}', 置信度={prob:.3f}")
                                    if keypoints and len(keypoints) > 0:
                                        logger.debug(f"页面 {page_idx+1}, 行 {i+1} 坐标点: {keypoints}")
                            
                            # 不同页面之间添加分隔
                            if page_idx < len(pages) - 1:
                                result_text += "\n----------\n"
                    # 兼容单页格式
                    elif "width" in data and "height" in data and "lines" in data:
                        # 记录页面尺寸
                        width = data.get("width", 0)
                        height = data.get("height", 0)
                        logger.info(f"识别页面尺寸: {width}x{height}")
                        
                        # 处理文本行
                        lines = data.get("lines", [])
                        logger.info(f"找到{len(lines)}行文本")
                        
                        for i, line in enumerate(lines):
                            if "text" in line:
                                # 获取文本内容
                                text = line["text"]
                                # 获取置信度
                                prob = line.get("prob", 0)
                                # 获取坐标点（如果存在）
                                keypoints = line.get("keypoints", [])
                                
                                # 添加到结果文本
                                result_text += text + "\n"
                                
                                # 记录调试信息
                                logger.info(f"行 {i+1}: 文本='{text}', 置信度={prob:.3f}")
                                if keypoints and len(keypoints) > 0:
                                    logger.debug(f"行 {i+1} 坐标点: {keypoints}")
                    # 兼容其他格式
                    elif "blocks" in data:
                        logger.info(f"找到blocks字段，包含{len(data['blocks'])}个文本块")
                        for i, block in enumerate(data["blocks"]):
                            if "text" in block:
                                block_text = block["text"]
                                result_text += block_text + "\n"
                                logger.info(f"文本块 {i+1}: {block_text[:30]}...")
                    elif "text" in data:
                        result_text = data["text"]
                        logger.info(f"使用text字段: {result_text[:50]}...")
                    elif "result" in data:
                        if isinstance(data["result"], list):
                            for item in data["result"]:
                                if isinstance(item, dict) and "text" in item:
                                    result_text += item["text"] + "\n"
                        elif isinstance(data["result"], dict) and "text" in data["result"]:
                            result_text = data["result"]["text"]
                        else:
                            result_text = str(data["result"])
                        logger.info(f"使用result字段: {result_text[:50]}...")
                    
                    if not result_text.strip():
                        result_text = "未识别出文字内容"
                        logger.warning("OCR结果为空")
                    
                    return result_text.strip(), data
                else:
                    logger.info(f"OCR任务处理中，等待 {wait_time} 秒...")
                    time.sleep(wait_time)
                    retries += 1
            
            return "OCR处理超时，请重试", None
        else:
            msg = content.get('msg')
            logger.error(f"OCR API调用失败: {msg}")
            return f"OCR识别失败: {msg}", None
    except Exception as e:
        logger.error(f"调用OCR API出错: {str(e)}")
        logger.error(traceback.format_exc())
        return f"OCR处理出错: {str(e)}", None

# 创建上传目录
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# 创建ASCII字符的临时工作目录
TEMP_DIR = "temp_ocr_work"
os.makedirs(TEMP_DIR, exist_ok=True)

# 聊天消息模型
class ChatMessage(BaseModel):
    role: str  # 'user' 或 'assistant'
    content: str

# 聊天请求模型
class ChatRequest(BaseModel):
    prompt: str
    history: Optional[List[ChatMessage]] = []

# 创建FastAPI应用
app = FastAPI(title="中医临床妇科辅助诊疗系统 - OCR服务")

# 配置CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 在生产环境中，应该指定允许的来源
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# OCR识别和分析
def perform_ocr(image_path):
    try:
        # 图像预处理 - 提高OCR准确性
        img = Image.open(image_path)
        img_cv = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2BGR)
        
        # 简单图像优化
        # 1. 调整大小（确保合适尺寸，不过大也不过小）
        height, width = img_cv.shape[:2]
        max_dimension = 2000  # 最大尺寸
        min_dimension = 800   # 最小尺寸
        
        if max(height, width) > max_dimension:
            # 缩小图像
            scale_factor = max_dimension / max(height, width)
            new_width = int(width * scale_factor)
            new_height = int(height * scale_factor)
            img_cv = cv2.resize(img_cv, (new_width, new_height))
            logger.info(f"图像已缩小: {width}x{height} -> {new_width}x{new_height}")
        elif min(height, width) < min_dimension and max(height, width) > min_dimension:
            # 放大图像
            scale_factor = min_dimension / min(height, width)
            new_width = int(width * scale_factor)
            new_height = int(height * scale_factor)
            img_cv = cv2.resize(img_cv, (new_width, new_height))
            logger.info(f"图像已放大: {width}x{height} -> {new_width}x{new_height}")
        
        # 2. 增强对比度（稍微增强，不过度处理）
        lab = cv2.cvtColor(img_cv, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
        l = clahe.apply(l)
        lab = cv2.merge((l,a,b))
        img_cv = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
        
        # 保存预处理后的图像
        processed_path = os.path.join(TEMP_DIR, f"processed_{uuid.uuid4().hex[:8]}.jpg")
        cv2.imwrite(processed_path, img_cv, [cv2.IMWRITE_JPEG_QUALITY, 95])  # 保存高质量图像
        logger.info(f"预处理后的图像已保存: {processed_path}")
        
        # 调用石榴AI OCR API
        logger.info("调用石榴AI OCR API识别图像...")
        ocr_text, ocr_data = call_ocr_api(processed_path)
        
        # 分析识别结果
        if ocr_text and ocr_text != "未识别出文字内容" and ocr_text != "OCR处理超时，请重试":
            logger.info(f"OCR识别成功: {ocr_text[:100]}...")
            analysis = analyze_medical_text(ocr_text)
        else:
            logger.warning(f"OCR识别结果为空或出错: {ocr_text}")
            analysis = "无法分析文本内容，请提供更清晰的图片。"
            
        # 清理临时预处理图像
        try:
            os.remove(processed_path)
        except:
            pass
            
        return ocr_text, analysis
    except Exception as e:
        logger.error(f"OCR处理错误: {str(e)}")
        raise HTTPException(status_code=500, detail=f"OCR处理失败: {str(e)}")

# 分析医疗文本
def analyze_medical_text(text):
    """
    根据OCR识别的文本，提取关键医疗信息并进行简单分析
    实际应用中，这里可以调用更复杂的NLP模型
    """
    if not text or text.startswith("OCR识别失败") or text.startswith("OCR处理出错") or text.startswith("未识别出文字"):
        return "无法分析文本内容，OCR识别未成功。请上传更清晰的图片重试。"
    
    # 记录原始文本长度
    logger.info(f"分析医疗文本，长度: {len(text)} 字符")
    
    # 示例关键词列表 - 症状
    symptoms = [
        "痛经", "月经不调", "经期延长", "经量过多", "闭经", "白带异常", "腹痛", 
        "头痛", "乏力", "腰痛", "肚子痛", "小腹痛", "痛", "出血", "发热", 
        "恶心", "呕吐", "畏寒", "怕冷", "低热", "虚弱", "浮肿", "水肿",
        "胸闷", "气短", "心慌", "心悸", "失眠", "多梦", "潮热", "盗汗",
        "面色晦暗", "口干", "口苦", "口臭", "烦躁", "焦虑", "抑郁", "情绪波动"
    ]
    
    # 示例关键词列表 - 诊断
    diagnoses = [
        "子宫内膜异位症", "子宫肌瘤", "多囊卵巢综合征", "盆腔炎", "宫颈糜烂",
        "功能失调性子宫出血", "卵巢囊肿", "宫颈炎", "阴道炎", "外阴炎",
        "盆腔积液", "输卵管炎", "月经不调", "不孕症", "更年期综合征",
        "妊娠", "怀孕", "宫外孕", "先兆流产", "习惯性流产", "带下病",
        "崩漏", "经行头痛", "经行腹痛", "经前期综合征"
    ]
    
    # 中医诊断和证型关键词
    tcm_patterns = [
        "气血不足", "阴虚内热", "血瘀痰凝", "肾阳虚衰", "肝郁气滞",
        "脾胃虚弱", "寒热错杂", "湿热下注", "肾虚", "肝郁", "血瘀",
        "肺热", "胃热", "肝火", "胃火", "肝肾阴虚", "脾虚", "湿热",
        "气滞血瘀", "寒凝血瘀", "湿热蕴结", "冲任不调", "肝肾不足",
        "肝气犯胃", "心脾两虚", "气血两虚", "阴阳两虚", "阳明腑实"
    ]
    
    # 中药关键词
    tcm_herbs = [
        "当归", "川芎", "白芍", "熟地", "丹参", "三七", "赤芍", "益母草", 
        "桃仁", "红花", "艾叶", "香附", "乌药", "五灵脂", "延胡索", "茜草", 
        "泽兰", "牛膝", "鸡血藤", "黄芪", "党参", "白术", "茯苓", "山药", 
        "柴胡", "郁金", "玫瑰花", "合欢皮", "夏枯草", "知母", "黄柏", "栀子"
    ]
    
    # 提取症状
    found_symptoms = []
    for symptom in symptoms:
        if symptom in text:
            found_symptoms.append(symptom)
    
    # 提取可能的诊断
    possible_diagnoses = []
    for diagnosis in diagnoses:
        if diagnosis in text:
            possible_diagnoses.append(diagnosis)
            
    # 提取中医证型
    tcm_patterns_found = []
    for pattern in tcm_patterns:
        if pattern in text:
            tcm_patterns_found.append(pattern)
    
    # 提取可能提到的中药
    tcm_herbs_found = []
    for herb in tcm_herbs:
        if herb in text:
            tcm_herbs_found.append(herb)
    
    # 构建分析结果
    analysis = ""
    
    if found_symptoms:
        analysis += f"检测到症状: {', '.join(found_symptoms)}\n"
    
    if possible_diagnoses:
        analysis += f"可能的诊断: {', '.join(possible_diagnoses)}\n"
        
    if tcm_patterns_found:
        analysis += f"相关中医证型: {', '.join(tcm_patterns_found)}\n"
        
    if tcm_herbs_found:
        analysis += f"提及的中药: {', '.join(tcm_herbs_found)}\n"
    
    if not found_symptoms and not possible_diagnoses and not tcm_patterns_found and not tcm_herbs_found:
        # 检查是否是检查报告类型
        if any(keyword in text for keyword in ["检查", "报告", "化验", "检验", "结果", "医嘱"]):
            analysis = "检测到医疗检查报告。由于内容复杂，建议医师仔细阅读原文进行专业判断。"
        else:
            analysis = "未检测到明确的妇科相关症状或诊断。建议进一步临床检查。"
    else:
        analysis += "\n建议: 以上分析仅基于图像OCR识别，请医师结合患者实际情况进行专业诊断。"
    
    return analysis

# API连接测试函数
def test_api_connectivity():
    """
    测试API服务器连接性（不进行实际OCR调用）
    """
    try:
        # 简单的连接测试，检查服务器是否可达
        import socket
        from urllib.parse import urlparse
        
        parsed_url = urlparse(OCR_API_URL)
        host = parsed_url.hostname
        port = parsed_url.port or (443 if parsed_url.scheme == 'https' else 80)
        
        logger.info(f"测试API服务器连接性: {host}:{port}")
        
        # 创建socket连接测试
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(5)
        result = sock.connect_ex((host, port))
        sock.close()
        
        if result == 0:
            logger.info("API服务器连接正常")
            return {"status": "success", "message": "API服务器连接正常"}
        else:
            logger.warning(f"API服务器连接失败，错误码: {result}")
            return {"status": "warning", "message": f"API服务器连接失败，错误码: {result}"}
            
    except Exception as e:
        logger.error(f"API连接测试异常: {str(e)}")
        return {"status": "error", "message": str(e)}

# 在应用启动时运行连接测试
try:
    logger.info("正在测试API服务器连接性...")
    connectivity_result = test_api_connectivity()
    logger.info(f"API连接测试结果: {connectivity_result}")
except Exception as e:
    logger.error(f"API连接测试出错: {str(e)}")
    logger.error(traceback.format_exc())

@app.post("/analyze-image")
async def analyze_image(image: UploadFile = File(...)):
    """
    上传图片并进行OCR分析
    """
    file_path = None
    try:
        # 验证文件类型
        if not image.content_type.startswith("image/"):
            raise HTTPException(status_code=400, detail="只接受图片文件")
        
        # 生成唯一文件名
        file_extension = os.path.splitext(image.filename)[1]
        unique_filename = f"{uuid.uuid4()}{file_extension}"
        file_path = os.path.join(UPLOAD_DIR, unique_filename)
        
        # 保存上传的文件
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(image.file, buffer)
        
        logger.info(f"保存图片: {file_path}")
        
        # 执行OCR识别和分析
        ocr_text, analysis = perform_ocr(file_path)
        
        # 根据OCR文本状态判断是否成功
        success = not (
            ocr_text.startswith("OCR处理出错") or 
            ocr_text.startswith("OCR识别失败") or
            ocr_text.startswith("OCR处理超时")
        )
        
        # 如果OCR识别失败但返回了具体错误，提供友好的错误信息
        if not success:
            diagnosis = "图像识别失败，请确保图片清晰并重试。错误详情：" + ocr_text
            if "API服务器返回错误状态码" in ocr_text or "API服务器返回空响应" in ocr_text:
                diagnosis += "。可能是OCR API服务器暂时不可用，请稍后重试。"
        else:
            diagnosis = analysis
        
        # 返回结果
        return JSONResponse(content={
            "success": success,
            "result": ocr_text,
            "diagnosis": diagnosis,
            "timestamp": datetime.now().isoformat()
        })
    
    except Exception as e:
        logger.error(f"处理图片时出错: {str(e)}")
        logger.error(traceback.format_exc())
        return JSONResponse(content={
            "success": False,
            "result": f"OCR处理出错: {str(e)}",
            "diagnosis": "图像处理过程中发生错误，请尝试使用更清晰的图片或不同的图片格式。",
            "timestamp": datetime.now().isoformat()
        }, status_code=200)  # 使用200而不是500，让前端能够处理错误消息
    finally:
        # 清理临时文件
        try:
            if file_path and os.path.exists(file_path):
                os.remove(file_path)
        except:
            pass

@app.post("/chat")
async def chat(request: ChatRequest):
    """
    聊天接口，这里简单实现，实际应用中可接入LLM
    """
    try:
        # 这里简单回复一些内容，实际应用中应该调用专业的医疗LLM
        response = "这是一个简单的回复。在实际应用中，这里应该调用中医临床妇科辅助诊疗模型来分析用户的问题。请上传相关医疗影像以获取更准确的分析。"
        
        # 记录用户提问和历史
        logger.info(f"用户提问: {request.prompt}")
        if request.history:
            logger.info(f"历史记录数量: {len(request.history)}")
        
        return JSONResponse(content={
            "response": response
        })
    
    except Exception as e:
        logger.error(f"处理聊天请求时出错: {str(e)}")
        raise HTTPException(status_code=500, detail=f"处理聊天请求时出错: {str(e)}")

@app.get("/")
async def root():
    return {"message": "中医临床妇科辅助诊疗系统 OCR服务已启动"}

if __name__ == "__main__":
    uvicorn.run("server:app", host="0.0.0.0", port=5000, reload=True)