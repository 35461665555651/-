

># 中医妇科临床辅助诊疗系统

本项目核心技术是利用基础模型qwen3：8b模型经过微调+构建lightrag知识图谱。
embedding模型是quentinz/bge-base-zh-v1.5:latest
详细操作如下：

### 1. 模型微调

在科大讯飞的星辰Mass平台上面进行一个微调。微调数据集是huggingface上面的神农数据集，下载链接在下面了

    git clone https://huggingface.co/datasets/michaelwzhu/ShenNong_TCM_Dataset
### 微调参数如下：
-   learning_rate: 0.0001
-   train_batch_size: 2
-   eval_batch_size: 2
-   seed: 42
-   gradient_accumulation_steps: 2
-   total_train_batch_size: 4
-   optimizer: Use adamw_torch with betas=(0.9,0.999) and epsilon=1e-08 and optimizer_args=No additional optimizer arguments
-   lr_scheduler_type: cosine
-   num_epochs: 10.0
-   mixed_precision_training: Native AMP

这边建议epoch的次数还可以在多一些,我训练的时候10轮的次数才刚好拟合。
### 架构版本如下：
-   PEFT 0.14.0
-   Transformers 4.51.3
-   Pytorch 2.2.0+cu121
-   Datasets 2.19.1
-   Tokenizers 0.21.1

##之后训练好的话把lightrag/example/.env文件修改一下模型的api、url和resourceID就可以用了。

 ### 2. lightrag的构建
 整个知识库我采用了《中医临床妇科诊疗指南》、《柴嵩岩中医妇科舌诊指南》、《妇科病名家医案》、《中药配伍应用》这些文献来进行构建，如果对想对知识库有所替换或添加的话可以在LightRAG-main\examples\knowledge_base文件夹中进行替换。
最后直接运行examples\lightrag_openai_compatible_demo.py这个文件就可以进行构建了。
提示：科大讯飞的对知识库进行处理的时候如果遇到敏感词会直接跳过，所以这边我建议不要让其直接过滤，可能会对后续最终的回答有影响，所以在处理文档的时候，一定要先进行一次人工过滤和筛选，这样对最后训练出来的效果的影响会很大。！！！
我的embedding模型是quentinz/bge-base-zh-v1.5:latest这个模型。用ollama来下载即可，命令如下：

    ollama pull quentinz/bge-base-zh-v1.5
如果想用其他的embedding模型也可以进行替换。
 ### 3.promote工程
 promote工程十分重要，你可以通过它来限制ai对你的回答的一些格式，可以参照我写的promote工程来修改或者重写。（这个根据你实际的项目具体分析）
  ### 4.运行
  做好了一些前置配置后，用anconda建立一个虚拟环境配置相关库即可运行，我的python版本是3.10.8
  examples\chat_with_rag.py，这个文件是可以直接进行对话的
  examples\api_main.py，这个文件是可以进行api调用的，如果想写网页的话通过调用。
 ### 5.声明
 本项目制作不易，如果觉得项目能够帮助你的话，麻烦给一个star。
 
