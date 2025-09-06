import os
import asyncio
import inspect
from dotenv import dotenv_values
from typing import List, Dict, Any, AsyncIterator

# FastAPI 和相关库
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn

from lightrag import LightRAG, QueryParam
from lightrag.llm.openai import openai_complete_if_cache
from lightrag.llm.ollama import ollama_embed
from lightrag.utils import EmbeddingFunc

from mcp.server.fastmcp import FastMCP
import httpx
import subprocess
import base64
from typing import Optional

from PIL import Image
import pytesseract  # 需要安装：pip install pytesseract
import os
import sys
from lightrag import LightRAG, QueryParam
from lightrag.kg.shared_storage import initialize_pipeline_status

# ==================== 配置加载 ====================
# 加载.env文件 - 使用跨平台路径
script_dir = os.path.dirname(os.path.abspath(__file__))
env_path = os.path.join(script_dir, ".env")
config = dotenv_values(env_path)

# 打印调试信息
print(f"脚本目录: {script_dir}")
print(f".env文件路径: {env_path}")
print(f".env文件是否存在: {os.path.exists(env_path)}")
print(f"加载的配置: {dict(config)}")

os.environ["OPENAI_API_KEY"] = config.get("OPENAI_API_KEY", "")

# 定义工作目录 - 使用跨平台路径
WORKING_DIR = os.path.join(os.path.dirname(script_dir), "dickens")

# ==================== LightRAG 核心函数 ====================

async def llm_model_func(prompt: str, system_prompt: str | None = None, history_messages: list = [], **kwargs) -> str:
    """调用您微调的大模型"""
    return await openai_complete_if_cache(
        config.get("LLM_MODEL"),
        prompt,
        system_prompt=system_prompt,
        history_messages=history_messages,
        api_key=config.get("OPENAI_API_KEY"),
        base_url=config.get("LLM_BINDING_HOST"),
        temperature=0.5,
        **kwargs,
    )

async def collect_stream_to_str(stream: AsyncIterator[str]) -> str:
    """
    收集异步生成器流的所有块，并将它们合并成一个字符串。
    """
    full_response = [chunk async for chunk in stream if chunk]
    return "".join(full_response)


# ==================== FastAPI 应用设置 ====================

# 1. 创建 FastAPI 应用实例
app = FastAPI(
    title="医疗诊断 RAG API",
    description="一个通过 LightRAG 调用本地知识库和微调模型的API",
    version="1.0.0"
)

# 2. 配置 CORS 中间件，允许前端访问
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 在生产环境中，建议替换为你的前端域名，例如 ["http://localhost:3000"]
    allow_credentials=True,
    allow_methods=["*"],  # 允许所有HTTP方法
    allow_headers=["*"],  # 允许所有HTTP请求头
)

# 3. 定义全局变量来存储RAG实例
rag_instance: LightRAG = None

# 4. 定义一个事件处理函数，在应用启动时执行
@app.on_event("startup")
async def startup_event():
    """
    应用启动时，初始化RAG系统并加载知识库。
    """
    global rag_instance
    print("正在初始化RAG系统并加载知识库...")
    rag_instance = LightRAG(
        working_dir=WORKING_DIR,
        llm_model_func=llm_model_func,
        embedding_func=EmbeddingFunc(
            embedding_dim=768,
            max_token_size=int(config.get("MAX_EMBED_TOKENS", "8192")),
            func=lambda texts: ollama_embed(
                texts,
                embed_model=config.get("EMBEDDING_MODEL"),
                host=config.get("EMBEDDING_BINDING_HOST"),
            ),
        ),
    )
    await rag_instance.initialize_storages()
    print("知识库加载完成！API服务已准备就绪。")


# 5. 定义请求体的数据模型
class ChatRequest(BaseModel):
    prompt: str
    history: List[Dict[str, str]] = []

# 6. 创建API端点
@app.post("/chat")
async def chat_with_rag(request: ChatRequest):
    """
    接收聊天请求，与RAG系统交互，并返回模型的响应。
    """
    global rag_instance
    if not rag_instance:
        raise HTTPException(status_code=503, detail="RAG系统尚未初始化，请稍后再试。")

    try:
        user_question = request.prompt
        # 将前端传入的 history 格式化为 LightRAG 需要的格式
        conversation_history = request.history
        
        print(f"收到问题: {user_question}")
        print(f"携带历史记录: {len(conversation_history)} 条")

        # 定义查询参数，使用从请求中获取的对话历史
        query_params = QueryParam(
            mode="local",
            stream=True, # 依然使用流式以获取完整思考过程，但我们会一次性返回给前端
            conversation_history=conversation_history,
            top_k=15,
            max_token_for_local_context=2000,
            max_token_for_text_unit=3000,
        )
        
        # 调用 aquery 方法进行查询
        response_stream = await rag_instance.aquery(user_question, param=query_params)
        
        # 收集流式响应并将其转换为单个字符串
        assistant_response = ""
        if inspect.isasyncgen(response_stream):
            assistant_response = await collect_stream_to_str(response_stream)
        else:
            assistant_response = str(response_stream)

        print(f"模型完整回答: {assistant_response}")
        
        # 返回最终的回答
        return {"response": assistant_response}

    except Exception as e:
        print(f"处理请求时发生错误: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# 7. 添加一个根路径用于测试服务是否运行
@app.get("/")
def read_root():
    return {"status": "医疗RAG API正在运行"}


# 8. (可选) 添加关闭事件，用于清理资源
@app.on_event("shutdown")
async def shutdown_event():
    global rag_instance
    if rag_instance:
        print("正在关闭存储连接...")
        await rag_instance.finalize_storages()

# ==================== 运行服务器 ====================
# 使用 uvicorn 运行 FastAPI 应用
# 在命令行中运行: uvicorn chat_with_rag:app --reload --host 0.0.0.0 --port 8000
if __name__ == "__main__":
    # 请注意：直接用 python chat_with_rag.py 运行，在某些环境下可能不如命令行稳定
    # 推荐使用上面的 uvicorn 命令来启动服务
    uvicorn.run(app, host="0.0.0.0", port=8000)

# 初始化FastMCP服务器
mcp = FastMCP("tcm-ocr")

async def process_medical_image(image_path: str = None, optimize_for_tcm: bool = True) -> str:
    """
    处理医学图像并识别文字，针对中医术语进行优化
    """
    if not image_path:
        print("未提供图片路径，将跳转到问答模式...")
        await start_qa_mode()
        return "已完成问答会话"
        
    # 检查文件是否存在
    if not os.path.exists(image_path):
        print(f"错误：无法找到图片文件 '{image_path}'")
        print("将跳转到问答模式...")
        await start_qa_mode()
        return "已完成问答会话"
    
    try:
        image = Image.open(image_path)
        text = pytesseract.image_to_string(image, lang='chi_sim')  # 使用中文简体模式
        
        if optimize_for_tcm:
            text = apply_tcm_terminology(text)
        
        print("OCR识别成功，识别内容：")
        print("-" * 50)
        print(text)
        print("-" * 50)
        print("正在使用识别结果进行知识库查询...")
        
        # 使用OCR结果进行LightRAG查询
        await process_ocr_with_lightrag(text)
        return text
    except Exception as e:
        print(f"OCR处理错误: {str(e)}")
        print("将跳转到问答模式...")
        await start_qa_mode()
        return f"OCR处理错误: {str(e)}"

def apply_tcm_terminology(text: str) -> str:
    # 应用中医术语词典和纠正逻辑
    # 这里也需要实际代码，不能只有注释
    return text  # 临时返回原文本，需替换为实际处理逻辑

async def process_ocr_with_lightrag(ocr_text: str):
    """使用LightRAG处理OCR识别的文本"""
    try:
        # 初始化LightRAG实例
        rag = LightRAG(
            working_dir=WORKING_DIR,
            # 此处需要配置您的embedding_func和llm_model_func
        )
        
        # 初始化存储
        await rag.initialize_storages()
        await initialize_pipeline_status()
        
        # 将OCR文本插入到知识库
        rag.insert(ocr_text)
        
        # 自动生成与OCR内容相关的问题
        questions = generate_relevant_questions(ocr_text)
        
        # 进入问答模式
        await interactive_qa(rag, questions, ocr_context=ocr_text)
        
    except Exception as e:
        print(f"LightRAG处理错误: {str(e)}")

def generate_relevant_questions(text: str) -> list:
    """根据OCR文本生成相关问题"""
    # 简单实现，实际应用中可以使用更复杂的算法
    questions = [
        "这个处方的主要功效是什么？",
        "这些药材有哪些常见的配伍关系？",
        "这个处方适用于哪些症状？"
    ]
    return questions

async def start_qa_mode():
    """启动直接问答模式"""
    print("欢迎使用中医临床妇科辅助诊疗系统问答模式")
    print("请输入您的问题，输入'退出'结束会话")
    
    try:
        # 初始化LightRAG实例
        rag = LightRAG(
            working_dir=WORKING_DIR,
            # 此处需要配置您的embedding_func和llm_model_func
        )
        
        # 初始化存储
        await rag.initialize_storages()
        await initialize_pipeline_status()
        
        # 进入交互式问答
        await interactive_qa(rag)
        
    except Exception as e:
        print(f"初始化问答系统失败: {str(e)}")

async def interactive_qa(rag, suggested_questions=None, ocr_context=None):
    """交互式问答系统"""
    if suggested_questions:
        print("您可以尝试以下问题：")
        for i, q in enumerate(suggested_questions, 1):
            print(f"{i}. {q}")
    
    while True:
        question = input("\n请输入您的问题 (输入'退出'结束): ")
        
        if question.lower() in ['退出', 'exit', 'quit']:
            print("谢谢使用，再见！")
            break
            
        # 如果输入是数字，并且有建议问题，则使用对应的建议问题
        if suggested_questions and question.isdigit():
            idx = int(question) - 1
            if 0 <= idx < len(suggested_questions):
                question = suggested_questions[idx]
                print(f"选择问题: {question}")
        
        try:
            # 创建查询参数
            query_param = QueryParam(
                mode="hybrid",
                conversation_history=[]  # 可以添加历史记录
            )
            
            # 如果有OCR上下文，可以修改查询参数
            if ocr_context:
                # 这里可以调整查询参数，利用OCR上下文
                pass
                
            # 执行查询
            response = await rag.query(question, param=query_param)
            print(f"\n回答: {response}")
            
        except Exception as e:
            print(f"查询处理错误: {str(e)}")

if __name__ == "__main__":
    import asyncio
    
    # 检查是否提供了图像路径
    if len(sys.argv) > 1:
        image_path = sys.argv[1]
        print(f"使用命令行提供的图像路径: {image_path}")
        asyncio.run(process_medical_image(image_path))
    else:
        # 交互式模式
        print("未提供图像路径，请选择操作模式：")
        print("1. 输入图像路径进行OCR")
        print("2. 直接进入问答模式")
        
        choice = input("请选择 (1/2): ")
        
        if choice == "1":
            image_path = input("请输入图像文件路径: ")
            asyncio.run(process_medical_image(image_path))
        else:
            asyncio.run(start_qa_mode())