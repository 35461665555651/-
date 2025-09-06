import React, { useState, useRef, useEffect } from 'react';
import microphoneIcon from '../assets/microphone-new.svg';

const VoiceRecognition = ({ onTranscript, disabled = false }) => {
    const [isRecording, setIsRecording] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const recognitionRef = useRef(null);
    const [isSupported, setIsSupported] = useState(false);
    
    // 强制重置状态的函数
    const forceResetState = () => {
        setIsRecording(false);
        setIsProcessing(false);
    };

    // 组件挂载时重置状态
    useEffect(() => {
        forceResetState();
    }, []);

    // 检查浏览器是否支持语音识别
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            setIsSupported(true);
            
            // 初始化语音识别
            const recognition = new SpeechRecognition();
            recognition.continuous = false;
            recognition.interimResults = false;
            recognition.lang = 'zh-CN'; // 设置为中文
            recognition.maxAlternatives = 1;
            
            // 识别结果处理
            recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                console.log('语音识别结果:', transcript);
                onTranscript(transcript);
                setIsRecording(false);
                setIsProcessing(false);
            };
            
            // 识别开始
            recognition.onstart = () => {
                console.log('语音识别开始');
                setIsRecording(true);
                setIsProcessing(false);
            };
            
            // 识别结束
            recognition.onend = () => {
                console.log('语音识别结束');
                setIsRecording(false);
                setIsProcessing(false);
            };
            
            // 识别错误
            recognition.onerror = (event) => {
                console.error('语音识别错误:', event.error);
                setIsRecording(false);
                setIsProcessing(false);
                
                let errorMessage = '语音识别失败';
                let detailedMessage = '';
                
                switch (event.error) {
                    case 'no-speech':
                        errorMessage = '未检测到语音';
                        detailedMessage = '请靠近麦克风说话并重试。';
                        break;
                    case 'audio-capture':
                        errorMessage = '无法访问麦克风';
                        detailedMessage = '请检查麦克风是否正常连接并授权浏览器使用麦克风权限。';
                        break;
                    case 'not-allowed':
                        errorMessage = '麦克风权限被拒绝';
                        detailedMessage = '请在浏览器地址栏点击麦克风图标，选择"始终允许"。';
                        break;
                    case 'network':
                        errorMessage = '网络连接问题';
                        detailedMessage = '语音识别需要网络连接。请检查：\n1. 网络连接是否正常\n2. 防火墙是否阻止了浏览器访问\n3. 尝试刷新页面重试';
                        break;
                    case 'service-not-allowed':
                        errorMessage = '语音服务不可用';
                        detailedMessage = '语音识别服务暂时不可用，请稍后重试。';
                        break;
                    case 'bad-grammar':
                        errorMessage = '语音识别配置错误';
                        detailedMessage = '请刷新页面重试。';
                        break;
                    case 'language-not-supported':
                        errorMessage = '不支持当前语言';
                        detailedMessage = '当前浏览器可能不支持中文语音识别。';
                        break;
                    default:
                        errorMessage = `语音识别错误: ${event.error}`;
                        detailedMessage = '请尝试刷新页面或使用其他浏览器。';
                }
                
                // 显示详细的错误信息
                const fullMessage = detailedMessage ? `${errorMessage}\n\n${detailedMessage}` : errorMessage;
                alert(fullMessage);
            };
            
            recognitionRef.current = recognition;
        } else {
            console.warn('浏览器不支持语音识别');
            setIsSupported(false);
        }
    }, [onTranscript]);

    // 开始录音
    const startRecording = () => {
        if (disabled || isRecording || isProcessing || !isSupported) return;
        
        try {
            recognitionRef.current.start();
        } catch (error) {
            console.error('启动语音识别失败:', error);
            alert('语音识别启动失败，请重试');
        }
    };

    // 停止录音
    const stopRecording = () => {
        if (!isRecording || !recognitionRef.current) return;
        
        try {
            recognitionRef.current.stop();
        } catch (error) {
            console.error('停止语音识别失败:', error);
        }
    };



    // 切换录音状态
    const toggleRecording = () => {
        if (isRecording) {
            stopRecording();
        } else {
            startRecording();
        }
    };



    if (!isSupported) {
        return (
            <button
                type="button"
                className="voice-button disabled"
                disabled={true}
                title="浏览器不支持语音识别"
            >
                <img src={microphoneIcon} alt="麦克风" style={{width: '20px', height: '20px'}} />
            </button>
        );
    }

    return (
        <button
            type="button"
            className={`voice-button ${
                isRecording ? 'recording' : 
                isProcessing ? 'processing' : 
                disabled ? 'disabled' : ''
            }`}
            onClick={toggleRecording}
            disabled={disabled || isProcessing}
            title={isRecording ? '点击停止录音' : '点击开始语音输入'}
        >
            {isRecording && (
                <span style={{color: '#ff4444', fontSize: '20px'}}>●</span>
            )}
            {!isRecording && !isProcessing && (
                <img src={microphoneIcon} alt="麦克风" style={{width: '20px', height: '20px'}} />
            )}
            {!isRecording && isProcessing && (
                <span style={{fontSize: '16px'}}>⏳</span>
            )}
        </button>
    );
};

export default VoiceRecognition;