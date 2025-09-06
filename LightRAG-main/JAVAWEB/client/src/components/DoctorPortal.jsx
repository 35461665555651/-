import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
// 引入polyfillg:\医疗问诊系统项目\挑战杯项目\LightRAG-main\JAVAWEB\server\target\hospital-system-1.0-SNAPSHOT.jarg:\医疗问诊系统项目\挑战杯项目\LightRAG-main\JAVAWEB\server\target\hospital-system-1.0-SNAPSHOT.jar
import '../utils/global-polyfill';
import { getApiUrl, getApiUrlWithId, API_PATHS } from '../utils/api-config';
import VoiceRecognition from './VoiceRecognition';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const DoctorPortal = () => {
    // 挂号队列状态
    const [appointments, setAppointments] = useState([]);
    // 药方状态
    const [prescriptions, setPrescriptions] = useState([]);
    // 药品列表状态 - 中医妇科常用中药
    const [medicines, setMedicines] = useState([
        { id: 1, name: '当归', specification: '10g', unit: '包' },
        { id: 2, name: '川芎', specification: '5g', unit: '包' },
        { id: 3, name: '白芍', specification: '10g', unit: '包' },
        { id: 4, name: '熟地黄', specification: '15g', unit: '包' },
        { id: 5, name: '党参', specification: '12g', unit: '包' },
        { id: 6, name: '白术', specification: '10g', unit: '包' },
        { id: 7, name: '茯苓', specification: '15g', unit: '包' },
        { id: 8, name: '甘草', specification: '6g', unit: '包' },
        { id: 9, name: '黄芪', specification: '15g', unit: '包' },
        { id: 10, name: '阿胶珠', specification: '10g', unit: '包' },
        { id: 11, name: '益母草', specification: '10g', unit: '包' },
        { id: 12, name: '香附', specification: '10g', unit: '包' },
        { id: 13, name: '柴胡', specification: '6g', unit: '包' },
        { id: 14, name: '薄荷', specification: '3g', unit: '包' },
        { id: 15, name: '桃仁', specification: '10g', unit: '包' },
        { id: 16, name: '红花', specification: '6g', unit: '包' },
        { id: 17, name: '丹参', specification: '10g', unit: '包' },
        { id: 18, name: '三七粉', specification: '3g', unit: '包' },
        { id: 19, name: '枸杞子', specification: '10g', unit: '包' },
        { id: 20, name: '菟丝子', specification: '15g', unit: '包' },
        { id: 21, name: '杜仲', specification: '10g', unit: '包' },
        { id: 22, name: '续断', specification: '15g', unit: '包' },
        { id: 23, name: '桑寄生', specification: '15g', unit: '包' },
        { id: 24, name: '艾叶', specification: '6g', unit: '包' },
        { id: 25, name: '吴茱萸', specification: '3g', unit: '包' },
        { id: 26, name: '肉桂', specification: '3g', unit: '包' },
        { id: 27, name: '附子', specification: '6g', unit: '包' },
        { id: 28, name: '干姜', specification: '6g', unit: '包' },
        { id: 29, name: '白芷', specification: '6g', unit: '包' },
        { id: 30, name: '川贝母', specification: '6g', unit: '包' },
        { id: 31, name: '陈皮', specification: '6g', unit: '包' },
        { id: 32, name: '半夏', specification: '6g', unit: '包' },
        { id: 33, name: '生姜', specification: '6g', unit: '包' },
        { id: 34, name: '大枣', specification: '6枚', unit: '包' },
        { id: 35, name: '山药', specification: '15g', unit: '包' },
        { id: 36, name: '莲子', specification: '10g', unit: '包' },
        { id: 37, name: '百合', specification: '12g', unit: '包' },
        { id: 38, name: '玉竹', specification: '10g', unit: '包' },
        { id: 39, name: '麦冬', specification: '10g', unit: '包' },
        { id: 40, name: '沙参', specification: '15g', unit: '包' },
        { id: 41, name: '石斛', specification: '10g', unit: '包' },
        { id: 42, name: '天冬', specification: '10g', unit: '包' },
        { id: 43, name: '知母', specification: '10g', unit: '包' },
        { id: 44, name: '黄柏', specification: '6g', unit: '包' },
        { id: 45, name: '栀子', specification: '6g', unit: '包' },
        { id: 46, name: '连翘', specification: '10g', unit: '包' },
        { id: 47, name: '金银花', specification: '10g', unit: '包' },
        { id: 48, name: '蒲公英', specification: '15g', unit: '包' },
        { id: 49, name: '板蓝根', specification: '15g', unit: '包' },
        { id: 50, name: '大青叶', specification: '10g', unit: '包' }
    ]);
    // 当前选中的病人
    const [currentPatient, setCurrentPatient] = useState(null);
    // 聊天消息状态
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    // 药方表单状态
    const [prescriptionForm, setPrescriptionForm] = useState({
        patientId: '',
        medicines: [],
        diagnosis: '',
        notes: ''
    });
    // 手动添加药品的状态
    const [customMedicine, setCustomMedicine] = useState({
        name: '',
        specification: '',
        unit: ''
    });
    // WebSocket客户端引用
    const stompClientRef = useRef(null);
    // 连接状态
    const [connected, setConnected] = useState(false);
    // AI诊断状态
    const [aiDiagnosis, setAiDiagnosis] = useState(null);
    // AI请求状态
    const [aiRequestPending, setAiRequestPending] = useState(false);

    // 图片上传相关状态
    const [selectedImage, setSelectedImage] = useState(null);
    const [imagePreviewUrl, setImagePreviewUrl] = useState('');
    const [isOcrProcessing, setIsOcrProcessing] = useState(false);
    const [ocrResult, setOcrResult] = useState('');
    const fileInputRef = useRef(null);

    // 初始化WebSocket连接 - 临时禁用WebSocket功能
    const initWebSocket = () => {
        console.log('WebSocket暂时禁用，使用轮询模式');
        setConnected(false);
        return () => {};
    };
    
    // 订阅患者更新 - 禁用
    const subscribeToPatientUpdates = (client, patientId) => {
        // 禁用
        console.log('患者订阅功能暂时禁用');
    };

    // 获取挂号队列
    const fetchAppointments = async () => {
        try {
            const response = await axios.get(getApiUrl(API_PATHS.APPOINTMENTS));
            console.log('获取挂号队列成功, 原始数据:', response.data);
            
            // 检查返回的数据中是否有chatHistory字段
            if (response.data && Array.isArray(response.data)) {
                response.data.forEach((appointment, index) => {
                    console.log(`预约${index + 1} ID:${appointment.id}, 患者:${appointment.patientName}`);
                    console.log(`  聊天记录存在: ${appointment.chatHistory ? '是' : '否'}`);
                    if (appointment.chatHistory) {
                        console.log(`  聊天记录长度: ${appointment.chatHistory.length} 字符`);
                    }
                });
            }
            
            setAppointments(response.data);
        } catch (error) {
            console.error('获取挂号队列失败:', error);
        }
    };

    // 获取药品列表
    const fetchMedicines = async () => {
        try {
            console.log('使用本地定义的中医妇科药品列表，共50种中药');
            // 保持使用本地定义好的中医妇科药品列表，不从服务器获取
        } catch (error) {
            console.error('获取药品列表失败:', error);
        }
    };

    // 获取药方列表
    const fetchPrescriptions = async () => {
        try {
            const response = await axios.get(getApiUrl(API_PATHS.PRESCRIPTIONS));
            if(response.data) {
                console.log('获取药方列表成功:', response.data);
                setPrescriptions(response.data);
            }
        } catch (error) {
            console.error('获取药方列表失败:', error);
        }
    };

    // 选择病人
    const handleSelectPatient = (patient) => {
        setCurrentPatient(patient);
        setPrescriptionForm(prev => ({
            ...prev,
            patientId: patient.id
        }));
        
        // 添加调试信息
        console.log('选择的患者信息:', patient);
        console.log('患者聊天记录原始数据:', patient.chatHistory);
        
        // 加载患者的聊天记录
        try {
            if (patient.chatHistory) {
                // 尝试解析JSON格式的聊天记录
                const chatHistory = JSON.parse(patient.chatHistory);
                console.log('解析后的聊天记录:', chatHistory);
                
                // 添加系统消息，表示正在加载历史记录
                const systemMessage = {
                    id: Date.now(),
                    text: `已选择患者：${patient.patientName}，正在加载聊天记录...`,
                    sender: 'system'
                };
                
                // 先清空现有消息，然后添加系统消息和患者的聊天记录
                setMessages([systemMessage]);
                
                // 检查聊天记录是否为有效数组
                if (Array.isArray(chatHistory) && chatHistory.length > 0) {
                    // 处理聊天记录中的消息，标记本地AI响应
                    const processedChatHistory = chatHistory.map(msg => {
                        // 如果是AI消息并且有isLocalResponse标记
                        if (msg.sender === 'ai' && msg.isLocalResponse) {
                            return {
                                ...msg,
                                text: msg.text + ' [本地AI回答]' // 在文本上标记本地AI回答
                            };
                        }
                        return msg;
                    });
                    
                    // 在短暂延迟后显示聊天记录，以便用户能够注意到正在加载的消息
                    setTimeout(() => {
                        setMessages([
                            {
                                id: Date.now(),
                                text: `已加载患者 ${patient.patientName} 的聊天记录，共 ${chatHistory.length} 条`,
                                sender: 'system'
                            },
                            ...processedChatHistory
                        ]);
                    }, 500);
                } else {
                    console.warn('聊天记录解析成功但为空数组或非数组格式:', chatHistory);
                    setMessages([{
                        id: Date.now(),
                        text: `已选择患者：${patient.patientName}，聊天记录格式异常`,
                        sender: 'system'
                    }]);
                }
            } else {
                console.log('患者无聊天记录');
                // 如果没有聊天记录，只显示系统消息
                setMessages([{
                    id: Date.now(),
                    text: `已选择患者：${patient.patientName}，无历史聊天记录`,
                    sender: 'system'
                }]);
            }
        } catch (error) {
            console.error('解析聊天记录失败:', error);
            // 显示错误消息
            setMessages([{
                id: Date.now(),
                text: `已选择患者：${patient.patientName}，但聊天记录加载失败: ${error.message}`,
                sender: 'system'
            }]);
        }
    };

    // 发送消息并获取AI响应
    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;
        
        // 添加医生消息到聊天框
        const doctorMessage = {
            id: Date.now(),
            text: newMessage,
            sender: 'doctor',
            timestamp: new Date().toISOString()
        };

        const updatedMessages = [...messages, doctorMessage];
        setMessages(updatedMessages);
        
        // 保存当前消息内容并清空输入框
        const currentMessage = newMessage;
        setNewMessage('');
        
        // 如果有选中的患者，自动发送消息到AI
        if (currentPatient) {
            setAiRequestPending(true);
            
            // 添加加载消息
            const loadingMsgId = Date.now();
            setMessages(prev => [...prev, {
                id: loadingMsgId,
                text: 'AI正在思考中...',
                sender: 'system',
                temporary: true
            }]);
            
            try {
                // [关键修改] 准备发送到新后端的数据
                const historyForApi = updatedMessages
                    .filter(msg => msg.sender === 'doctor' || msg.sender === 'ai') // 只保留用户和AI的对话
                    .map(msg => ({
                        role: msg.sender === 'doctor' ? 'user' : 'assistant',
                        content: msg.text
                    }));

                console.log('发送给新后端的消息:', currentMessage);
                console.log('发送给新后端的历史记录:', historyForApi);
                
                // [关键修改] 调用新的Python后端API
                const response = await fetch(
                    "http://localhost:8000/chat", // 确保这里的IP和端口与你的Python服务一致
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            prompt: currentMessage, 
                            history: historyForApi
                        }),
                    }
                );
                
                // 移除临时加载消息
                setMessages(prev => prev.filter(msg => !msg.temporary));
                
                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.detail || `API响应错误: ${response.status}`);
                }
                
                const data = await response.json();
                console.log('从新后端收到的AI响应数据:', data);
                
                // [关键修改] 简化响应处理
                const aiResponseText = data.response;
                
                if (aiResponseText) {
                    setMessages(prev => [...prev, {
                        id: Date.now(),
                        text: aiResponseText,
                        sender: 'ai'
                    }]);
                    // 保存AI诊断结果
                    setAiDiagnosis(aiResponseText);
                } else {
                    throw new Error("AI返回的响应为空");
                }
                
            } catch (error) {
                console.error('AI请求失败:', error);
                
                // 移除临时加载消息
                setMessages(prev => prev.filter(msg => !msg.temporary));
                
                setMessages(prev => [...prev, {
                    id: Date.now(),
                    text: `AI响应失败: ${error.message}`,
                    sender: 'system'
                }]);
            } finally {
                setAiRequestPending(false);
            }
        }
    };

    // 添加药品到药方
    const handleAddMedicine = (medicine) => {
        const exists = prescriptionForm.medicines.some(item => item.id === medicine.id);
        if (!exists) {
            setPrescriptionForm(prev => ({
                ...prev,
                medicines: [...prev.medicines, { 
                    id: medicine.id,
                    name: medicine.name,
                    specification: medicine.specification,
                    unit: medicine.unit,
                    quantity: 1 
                }]
            }));
        } else {
            alert('已添加该药品');
        }
    };

    // 更新药品数量
    const handleUpdateQuantity = (medicineId, quantity) => {
        setPrescriptionForm(prev => ({
            ...prev,
            medicines: prev.medicines.map(med => 
                med.id === medicineId ? { ...med, quantity } : med
            )
        }));
    };

    // 移除药品
    const handleRemoveMedicine = (medicineId) => {
        setPrescriptionForm(prev => ({
            ...prev,
            medicines: prev.medicines.filter(med => med.id !== medicineId)
        }));
    };

    // 处理自定义药品输入变化
    const handleCustomMedicineChange = (e) => {
        const { name, value } = e.target;
        setCustomMedicine(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // 添加自定义药品
    const handleAddCustomMedicine = () => {
        // 验证输入
        if (!customMedicine.name || !customMedicine.specification || !customMedicine.unit) {
            alert('请填写完整药品信息');
            return;
        }

        // 创建一个新的药品对象
        const newMedicine = {
            id: `custom-${Date.now()}`, // 生成一个唯一ID
            name: customMedicine.name,
            specification: customMedicine.specification,
            unit: customMedicine.unit,
            quantity: 1
        };

        // 添加到已选药品列表
        setPrescriptionForm(prev => ({
            ...prev,
            medicines: [...prev.medicines, newMedicine]
        }));

        // 重置输入表单
        setCustomMedicine({
            name: '',
            specification: '',
            unit: ''
        });
    };

    // 处理语音转录结果
    const handleVoiceTranscript = (transcript) => {
        if (transcript && transcript.trim()) {
            // 将语音转录的文本添加到输入框中
            setNewMessage(prev => {
                // 如果输入框已有内容，在后面添加空格和新文本
                const separator = prev.trim() ? ' ' : '';
                return prev + separator + transcript;
            });
        }
    };

    // 处理图片选择
    const handleImageSelect = (e) => {
        e.preventDefault();
        const file = e.target.files[0];
        if (file) {
            setSelectedImage(file);
            
            // 创建图片预览URL
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreviewUrl(reader.result);
            };
            reader.readAsDataURL(file);
            
            // 重置OCR结果
            setOcrResult('');
        }
    };

    // 处理图片上传并进行OCR分析
    const handleImageUpload = async () => {
        if (!selectedImage) {
            alert('请先选择图片');
            return;
        }
        
        try {
            setIsOcrProcessing(true);
            
            // 显示处理状态信息
            const loadingMsgId = Date.now();
            setMessages(prev => [...prev, {
                id: loadingMsgId,
                text: '正在分析图片...',
                sender: 'system',
                temporary: true
            }]);
            
            // 准备表单数据
            const formData = new FormData();
            formData.append('image', selectedImage);
            
            // 调用OCR分析API
            const response = await fetch(
                "http://localhost:5000/analyze-image", // 确保这里的IP和端口与你的Python服务一致
                {
                    method: "POST",
                    body: formData,
                }
            );
            
            // 移除临时加载消息
            setMessages(prev => prev.filter(msg => !msg.temporary));
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || `API响应错误: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('OCR分析结果:', data);
            
            // 处理OCR结果
            if (data.result) {
                // 存储结果，但不在界面上单独显示
                setOcrResult(data.result);
                
                // 图片分析成功后，添加医生上传图片的消息和OCR分析结果
                setMessages(prev => [...prev, {
                    id: Date.now(),
                    text: `图片OCR分析结果：\n${data.result}`,
                    sender: 'system'
                }]);
                
                // 如果有诊断建议，显示为AI消息
                if (data.diagnosis) {
                    setMessages(prev => [...prev, {
                        id: Date.now() + 1,
                        text: `AI诊断建议（请医生自行评估后决定是否采用）：\n${data.diagnosis}`,
                        sender: 'ai'
                    }]);
                }
                
                // 分析完成后清除图片预览
                clearSelectedImage();
            } else {
                throw new Error("OCR分析结果为空");
            }
            
        } catch (error) {
            console.error('OCR分析失败:', error);
            
            // 移除临时加载消息
            setMessages(prev => prev.filter(msg => !msg.temporary));
            
            setMessages(prev => [...prev, {
                id: Date.now(),
                text: `图片分析失败: ${error.message}`,
                sender: 'system'
            }]);
        } finally {
            setIsOcrProcessing(false);
        }
    };

    // 触发文件选择对话框
    const triggerFileInput = () => {
        if (fileInputRef.current) {
            fileInputRef.current.click();
        }
    };

    // 清除已选择的图片
    const clearSelectedImage = () => {
        setSelectedImage(null);
        setImagePreviewUrl('');
        setOcrResult('');
        
        // 重置文件输入
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // 提交药方
    const handleSubmitPrescription = async () => {
        if (!currentPatient || !prescriptionForm.diagnosis) {
            alert('请填写完整信息');
            return;
        }
        
        try {
            // 准备药方数据
            const prescriptionData = {
                patientId: currentPatient.id,
                diagnosis: prescriptionForm.diagnosis,
                notes: prescriptionForm.notes,
                items: prescriptionForm.medicines.map(medicine => {
                    // 处理自定义药品ID，转换为数值型ID
                    let medicineId = medicine.id;
                    if (typeof medicineId === 'string' && medicineId.startsWith('custom-')) {
                        medicineId = parseInt(medicineId.replace('custom-', '')) || 0;
                    }
                    
                    return {
                        medicineId: medicineId,
                        medicineName: medicine.name,
                        medicineSpecification: medicine.specification,
                        medicineUnit: medicine.unit,
                        quantity: medicine.quantity
                    };
                })
            };
            
            // 提交药方
            await axios.post(getApiUrl(API_PATHS.PRESCRIPTIONS), prescriptionData);
            
            // 更新医生与患者的聊天记录到预约状态
            // 保留聊天记录中的所有消息，并添加新的医生诊断记录
            let updatedChatHistory = [];
            
            console.log('正在处理聊天记录，当前消息数量:', messages.length);
            
            // 如果有现有聊天记录，保留它
            if (currentPatient.chatHistory) {
                try {
                    const existingHistory = JSON.parse(currentPatient.chatHistory);
                    console.log('从患者读取到已有聊天记录:', existingHistory.length, '条');
                    
                    // 确保解析结果是数组
                    if (Array.isArray(existingHistory)) {
                        updatedChatHistory = existingHistory;
                    } else {
                        console.warn('现有聊天记录格式不是数组:', typeof existingHistory);
                        updatedChatHistory = messages.filter(msg => msg.sender !== 'system');
                    }
                } catch (e) {
                    console.error("解析现有聊天记录失败:", e);
                    // 如果解析失败，使用当前聊天记录
                    updatedChatHistory = messages.filter(msg => msg.sender !== 'system');
                }
            } else {
                console.log('患者没有现有聊天记录，使用当前会话消息');
                // 否则使用当前会话中的消息，过滤掉系统消息
                updatedChatHistory = messages.filter(msg => msg.sender !== 'system');
            }
            
            // 添加诊断结果作为医生发送的消息
            const diagnosisMessage = {
                id: Date.now(),
                text: `诊断结果: ${prescriptionForm.diagnosis}`,
                sender: 'doctor',
                timestamp: new Date().toISOString()
            };
            updatedChatHistory.push(diagnosisMessage);
            
            if (prescriptionForm.notes) {
                const notesMessage = {
                    id: Date.now() + 1,
                    text: `医嘱: ${prescriptionForm.notes}`,
                    sender: 'doctor',
                    timestamp: new Date().toISOString()
                };
                updatedChatHistory.push(notesMessage);
            }
            
            const finalChatHistoryJson = JSON.stringify(updatedChatHistory);
            console.log('最终聊天记录条数:', updatedChatHistory.length);
            
            // 更新预约状态和聊天记录
            await axios.put(getApiUrlWithId(API_PATHS.APPOINTMENTS, currentPatient.id), {
                id: currentPatient.id,
                diagnosis: prescriptionForm.diagnosis,
                notes: prescriptionForm.notes,
                status: '已诊断',
                chatHistory: finalChatHistoryJson
            });
            
            // 重置表单
            setPrescriptionForm({
                patientId: '',
                medicines: [],
                diagnosis: '',
                notes: ''
            });
            
            setCurrentPatient(null);
            
            // 刷新数据（使用HTTP请求）
            fetchAppointments();
            fetchPrescriptions();
            
            alert('药方已提交');
        } catch (error) {
            console.error('提交失败:', error);
            alert('提交失败，请重试');
        }
    };

    // 手动刷新队列
    const handleRefreshQueue = () => {
        // WebSocket暂时禁用，直接使用HTTP请求
        fetchAppointments();
    };

    // 初始化
    useEffect(() => {
        fetchAppointments();
        fetchMedicines();
        fetchPrescriptions();
        setMessages([{
            id: Date.now(),
            text: '欢迎使用医生工作站，您可以在左侧选择患者，并在聊天框中提问获取AI辅助诊断。',
            sender: 'system'
        }]);
        // 不再检测AI连接
        const cleanup = initWebSocket();
        const interval = setInterval(() => {
            fetchAppointments();
        }, 5000);
        return () => {
            clearInterval(interval);
            cleanup();
        };
    }, []);
    
    return (
        <div className="doctor-portal">
            <div className="portal-header">
                <h1>医生工作站</h1>
                {/* 隐藏连接状态显示*/}
            </div>
            
            <div className="portal-content">
                {/* 左侧：挂号队列 */}
                <div className="queue-section">
                    <h2>挂号队列</h2>
                    <div className="appointments-list">
                        {appointments.map(appointment => (
                            <div 
                                key={appointment.id} 
                                className={`appointment-card ${currentPatient?.id === appointment.id ? 'selected' : ''}`}
                                onClick={() => handleSelectPatient(appointment)}
                            >
                                <div className="patient-info">
                                    <h3>{appointment.patientName}</h3>
                                    <p>就诊科室: {appointment.departmentName || '未指定科室'}</p>
                                    <p>看诊医生: {appointment.doctorName || '未指定医生'}</p>
                                    <p>挂号时间: {appointment.registrationTime ? (() => {
                                        // 从ISO字符串创建日期对象
                                        const date = new Date(appointment.registrationTime);
                                        // 添加8小时时区偏移 (中国标准时间 UTC+8)
                                        const localDate = new Date(date.getTime() + 8 * 60 * 60 * 1000);
                                        return localDate.toLocaleString('zh-CN', {
                                            year: 'numeric',
                                            month: '2-digit',
                                            day: '2-digit',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                            second: '2-digit',
                                            hour12: false
                                        });
                                    })() : '未知时间'}</p>
                                </div>
                                <div className={`appointment-status ${appointment.status === '已诊断' ? 'status-completed' : 'status-pending'}`}>
                                    {appointment.status || '待诊断'}
                                </div>
                            </div>
                        ))}
                        {appointments.length === 0 && (
                            <div className="no-appointments">
                                暂无挂号患者
                            </div>
                        )}
                    </div>
                </div>

                {/* 中间：聊天框和图片上传 */}
                <div className="chat-section">
                    <h2>医疗决策</h2>
                    
                    {/* 隐藏文件输入框 */}
                            <input 
                                ref={fileInputRef}
                                type="file" 
                                accept="image/*" 
                                style={{ display: 'none' }}
                                onChange={handleImageSelect} 
                    />
                    
                    {/* 将选中的图片显示在聊天框上方 */}
                    {selectedImage && (
                        <div className="chat-image-preview">
                            <div className="chat-image-container">
                                <img 
                                    src={imagePreviewUrl} 
                                    alt="上传图片" 
                                    className="chat-uploaded-image" 
                            />
                            <button 
                                    className="chat-image-remove" 
                                    onClick={clearSelectedImage}
                                disabled={isOcrProcessing}
                            >
                                    &times;
                            </button>
                                {isOcrProcessing ? 
                                    <div className="chat-image-processing">处理中...</div> : 
                                    <button 
                                        className="chat-image-analyze" 
                                        onClick={handleImageUpload}
                                        disabled={isOcrProcessing}
                                    >
                                        分析图片
                                    </button>
                                }
                        </div>
                            </div>
                        )}
                    
                    <div className="chat-messages">
                        {messages.map(message => {
                            // 处理不同类型的消息
                            if (message.sender === 'ai-thinking') {
                                return (
                                    <div key={message.id} className="message ai-thinking">
                                        <div className="message-content thinking-content">
                                            <div className="think-title">AI思考过程:</div>
                                            <div className="think-text">{message.text.replace('AI思考过程：\n', '')}</div>
                                        </div>
                                    </div>
                                );
                            } else {
                                // 格式化时间戳
                                let timeDisplay = '';
                                if (message.timestamp) {
                                    const date = new Date(message.timestamp);
                                    if (!isNaN(date)) {
                                        // 直接使用本地时间，不再手动加8小时
                                        timeDisplay = date.toLocaleString('zh-CN', {
                                            month: '2-digit',
                                            day: '2-digit',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                            hour12: false
                                        });
                                    }
                                }
                                
                                // 根据是否是本地AI回答添加额外的类名
                                const isLocalAI = message.sender === 'ai' && (message.isLocalResponse || message.text.includes('[本地AI回答]'));
                                const messageClassName = `message ${message.sender}${isLocalAI ? ' local-ai' : ''}`;

                                // 新增：抽取<think>内容，并将其与正文分别渲染
                                let displayText = message.text || '';
                                let thinkContent = null;
                                if (typeof displayText === 'string' && displayText.includes('<think>') && displayText.includes('</think>')) {
                                    const m = displayText.match(/<think>([\s\S]*?)<\/think>/);
                                    if (m && m[1]) {
                                        thinkContent = m[1].trim();
                                        displayText = displayText.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
                                    }
                                }
                                
                                return (
                                    <div key={message.id} className={messageClassName}>
                                        <div className="message-content">
                                            {/* 正文使用 Markdown 渲染，支持粗体、列表、标题等 */}
                                            <ReactMarkdown remarkPlugins={[remarkGfm]}>{displayText}</ReactMarkdown>

                                            {/* 若包含思考过程，则折叠展示 */}
                                            {thinkContent && (
                                                <details className="think-content" style={{ marginTop: '8px' }}>
                                                    <summary className="think-title" style={{ cursor: 'pointer', fontWeight: 600 }}>AI思考过程（展开/收起）</summary>
                                                    <div className="think-text" style={{ marginTop: '6px' }}>
                                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{thinkContent}</ReactMarkdown>
                                                    </div>
                                                </details>
                                            )}
                                        </div>
                                        {timeDisplay && (
                                            <div className="message-timestamp">{timeDisplay}</div>
                                        )}
                                    </div>
                                );
                            }
                        })}
                    </div>
                    <div className="chat-controls">
                        <form className="chat-input-form" onSubmit={handleSendMessage}>
                            <VoiceRecognition 
                                onTranscript={handleVoiceTranscript}
                                disabled={aiRequestPending}
                            />
                            <button 
                                type="button" 
                                className="file-upload-btn" 
                                onClick={triggerFileInput}
                            >
                                <i className="fas fa-paperclip"></i>
                                添加文件
                            </button>
                            <input 
                                type="text" 
                                className="chat-input" 
                                value={newMessage} 
                                onChange={e => setNewMessage(e.target.value)} 
                                placeholder="输入消息..."
                            />
                            <button type="submit" className="send-button">发送</button>
                        </form>
                    </div>
                </div>

                {/* 右侧：开具药方 */}
                <div className="prescription-section">
                    <h2>开具药方</h2>
                    {currentPatient ? (
                        <div className="prescription-form">
                            <div className="patient-info">
                                <h3>患者信息</h3>
                                <p>姓名：{currentPatient.patientName}</p>
                                <p>科室：{currentPatient.departmentName || '未指定科室'}</p>
                                <p>医生：{currentPatient.doctorName || '未指定医生'}</p>
                                <p>症状：{currentPatient.symptoms}</p>
                            </div>

                            <div className="medicine-selection">
                                <h3>选择药品 (常见药品)</h3>
                                <div className="medicines-list">
                                    {medicines.map(medicine => (
                                        <div key={medicine.id} className="medicine-item">
                                            <span title={`${medicine.name} - ${medicine.specification}`}>{medicine.name}</span>
                                            <button onClick={() => handleAddMedicine(medicine)}>
                                                +
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                
                                <div className="custom-medicine-form">
                                    <h3>手动添加药品</h3>
                                    <div className="custom-medicine-inputs">
                                        <div className="input-group">
                                            <label>药品名称</label>
                                            <input
                                                type="text"
                                                name="name"
                                                value={customMedicine.name}
                                                onChange={handleCustomMedicineChange}
                                                placeholder="如：当归"
                                            />
                                        </div>
                                        <div className="input-group">
                                            <label>规格</label>
                                            <input
                                                type="text"
                                                name="specification"
                                                value={customMedicine.specification}
                                                onChange={handleCustomMedicineChange}
                                                placeholder="如：500mg*24粒"
                                            />
                                        </div>
                                        <div className="input-group">
                                            <label>单位</label>
                                            <input
                                                type="text"
                                                name="unit"
                                                value={customMedicine.unit}
                                                onChange={handleCustomMedicineChange}
                                                placeholder="如：盒"
                                            />
                                        </div>
                                        <button 
                                            type="button" 
                                            className="add-custom-medicine-btn"
                                            onClick={handleAddCustomMedicine}
                                        >
                                            添加
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="selected-medicines">
                                <h3>已选药品</h3>
                                <div className="selected-medicines-list">
                                    {prescriptionForm.medicines.map(medicine => (
                                        <div key={medicine.id} className="selected-medicine">
                                            <div className="medicine-details">
                                                <span className="medicine-name">{medicine.name}</span>
                                                <span className="medicine-spec">{medicine.specification}</span>
                                                <div className="medicine-quantity">
                                                    <label>数量:</label>
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        value={medicine.quantity}
                                                        onChange={(e) => handleUpdateQuantity(medicine.id, parseInt(e.target.value))}
                                                    />
                                                    <span className="unit">{medicine.unit}</span>
                                                </div>
                                            </div>
                                            <button onClick={() => handleRemoveMedicine(medicine.id)}>
                                                删除
                                            </button>
                                        </div>
                                    ))}
                                    {prescriptionForm.medicines.length === 0 && (
                                        <div className="no-medicines">
                                            尚未选择药品
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="diagnosis-input">
                                <h3>诊断结果</h3>
                                <textarea
                                    value={prescriptionForm.diagnosis}
                                    onChange={(e) => setPrescriptionForm(prev => ({
                                        ...prev,
                                        diagnosis: e.target.value
                                    }))}
                                    placeholder="请输入诊断结果..."
                                />
                            </div>

                            <div className="notes-input">
                                <h3>医嘱</h3>
                                <textarea
                                    value={prescriptionForm.notes}
                                    onChange={(e) => setPrescriptionForm(prev => ({
                                        ...prev,
                                        notes: e.target.value
                                    }))}
                                    placeholder="请输入医嘱..."
                                />
                            </div>

                            <button 
                                className="submit-prescription"
                                onClick={handleSubmitPrescription}
                            >
                                提交药方
                            </button>
                        </div>
                    ) : (
                        <div className="no-patient-selected">
                            请先选择一位患者
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default DoctorPortal;