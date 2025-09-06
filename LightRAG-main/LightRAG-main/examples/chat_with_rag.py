import os
import asyncio
import inspect
from dotenv import dotenv_values
from typing import List, Dict, Any, AsyncIterator

from lightrag import LightRAG, QueryParam
from lightrag.llm.openai import openai_complete_if_cache
from lightrag.llm.ollama import ollama_embed
from lightrag.utils import EmbeddingFunc

# ==================== 手动加载配置 ====================
# 继续使用这种最可靠的方式加载配置
config = dotenv_values("G:/医疗问诊系统项目/挑战杯项目/LightRAG-main/LightRAG-main/examples/.env")
os.environ["OPENAI_API_KEY"] = config.get("OPENAI_API_KEY", "")
# =======================================================

# 定义工作目录，确保与之前注入数据时使用的目录一致
WORKING_DIR = "./dickens"

# --- 辅助函数，与之前的脚本基本一致 ---

async def llm_model_func(prompt: str, system_prompt: str | None = None, history_messages: list = [], **kwargs) -> str:
    """调用您微调的大模型"""
    return await openai_complete_if_cache(
        config.get("LLM_MODEL"),
        prompt,
        system_prompt=system_prompt,
        history_messages=history_messages,
        api_key=config.get("OPENAI_API_KEY"),
        base_url=config.get("LLM_BINDING_HOST"),
        # --- 新增的参数 ---
        temperature=0.5,  # 设置一个很低的值，让回答更稳定、更具事实性
        # max_tokens=2048, # 您也可以在这里限制最大输出长度
        # ---
        **kwargs,
    )

async def print_and_collect_stream(stream: AsyncIterator[str]) -> str:
    """
    一个经过改造的函数，它不仅能流式打印模型的回答，还能将完整的回答收集起来并返回。
    这对于将模型的回答存入历史记录至关重要。
    """
    full_response = []
    print("\n模型回答：")
    async for chunk in stream:
        if chunk:
            print(chunk, end="", flush=True)
            full_response.append(chunk)
    print("\n" + "="*50)
    return "".join(full_response)

async def initialize_rag() -> LightRAG:
    """
    初始化 LightRAG 系统，加载已存在的知识库。
    """
    print("正在初始化RAG系统并加载知识库...")
    rag = LightRAG(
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
    await rag.initialize_storages()
    print("知识库加载完成！现在您可以开始提问了。")
    return rag

# --- 多轮对话的核心实现 ---

async def main():
    """
    主函数，负责初始化RAG并进入一个多轮对话循环。
    """
    rag = await initialize_rag()
    
    # 初始化一个空的列表来存储对话历史
    # 它的格式必须是 [{'role': 'user', 'content': '...'}, {'role': 'assistant', 'content': '...'}]
    conversation_history: List[Dict[str, str]] = []

    try:
        while True:
            user_question = input("您：")
            
            if user_question.strip().lower() == '退出':
                print("感谢使用，再见！")
                break

            # 定义查询参数，这次我们传入了 conversation_history
            # LightRAG文档指出，通过传入历史记录，模型可以理解上下文相关的查询
            query_params = QueryParam(
                mode="local",  # 继续使用基于向量的local模式
                stream=True,
                conversation_history=conversation_history,  # 传入到目前为止的全部对话历史
                top_k=15,
                max_token_for_local_context=2000,
                max_token_for_text_unit=3000,
            )
            
            # 调用 aquery 方法进行查询
            response_stream = await rag.aquery(user_question, param=query_params)
            
            # 流式打印回答，并收集完整的回答文本
            assistant_response = ""
            if inspect.isasyncgen(response_stream):
                assistant_response = await print_and_collect_stream(response_stream)
            else:
                assistant_response = str(response_stream)
                print("\n模型回答：")
                print(assistant_response)
                print("\n" + "="*50)

            # 【关键步骤】更新对话历史
            # 将当前这轮的用户问题和模型回答都追加到历史记录中
            conversation_history.append({"role": "user", "content": user_question})
            conversation_history.append({"role": "assistant", "content": assistant_response})
            
    except KeyboardInterrupt:
        print("\n检测到中断，正在退出...")
    except Exception as e:
        print(f"\n发生了一个错误: {e}")
    finally:
        # 确保在退出时正确关闭存储
        print("正在关闭存储连接...")
        if rag:
            await rag.finalize_storages()

if __name__ == "__main__":
    asyncio.run(main())