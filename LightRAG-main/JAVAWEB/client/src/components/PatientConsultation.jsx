import { useState, useRef, useEffect } from 'react'
import axios from 'axios'
import { getApiUrl, getApiUrlWithId, API_PATHS } from '../utils/api-config'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

const PatientConsultation = () => {
  const [messages, setMessages] = useState([
    { 
      id: 1, 
      text: '您好，我是AI医疗助手。请先完善您的个人信息，然后描述您的症状，我会为您提供初步诊断和就医建议。', 
      sender: 'ai' 
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [showUserInfoModal, setShowUserInfoModal] = useState(true);
  const [userInfo, setUserInfo] = useState({
    name: '',
    phone: '',
    idCard: ''
  });
  const [validationErrors, setValidationErrors] = useState({ name: '', phone: '', idCard: '' });
  const [currentDepartment, setCurrentDepartment] = useState(null);
  const [appointmentDate, setAppointmentDate] = useState('');
  // 新增状态 - AI服务状态
  const [aiServiceStatus, setAiServiceStatus] = useState({
    available: true,
    lastChecked: null,
    error: null,
    fallbackMode: false
  });
  
  // 添加测试连接状态
  const [testingConnection, setTestingConnection] = useState(false);
  
  // 科室分类
  const departmentCategories = [
    { id: 'internal', name: '内科系列' },
    { id: 'surgery', name: '外科系列' },
    { id: 'geriatric', name: '老年医学系列' },
    { id: 'obgyn', name: '妇儿科系列' },
    { id: 'other', name: '其他科室' },
    { id: 'technical', name: '医技类科室' },
  ];
  
  // 多科室和医生数据
  const allDepartments = [
    // 内科系列
    { id: 1, name: '内科', category: 'internal', doctors: getCommonDoctors('内科') },
    { id: 2, name: '心血管内科', category: 'internal', doctors: getCommonDoctors('心血管内科') },
    { id: 3, name: '呼吸与危重症医学科', category: 'internal', doctors: getCommonDoctors('呼吸与危重症医学科') },
    { id: 4, name: '内分泌科', category: 'internal', doctors: getCommonDoctors('内分泌科') },
    { id: 5, name: '血液内科', category: 'internal', doctors: getCommonDoctors('血液内科') },
    { id: 6, name: '消化内科', category: 'internal', doctors: getCommonDoctors('消化内科') },
    { id: 7, name: '肾内科', category: 'internal', doctors: getCommonDoctors('肾内科') },
    { id: 8, name: '精神内科', category: 'internal', doctors: getCommonDoctors('精神内科') },
    { id: 9, name: '风湿免疫科', category: 'internal', doctors: getCommonDoctors('风湿免疫科') },
    { id: 10, name: '感染病科', category: 'internal', doctors: getCommonDoctors('感染病科') },
    { id: 11, name: '肿瘤科', category: 'internal', doctors: getCommonDoctors('肿瘤科') },
    { id: 12, name: '皮肤科', category: 'internal', doctors: getCommonDoctors('皮肤科') },
    { id: 13, name: '全科医学科', category: 'internal', doctors: getCommonDoctors('全科医学科') },
    
    // 外科系列
    { id: 14, name: '外科', category: 'surgery', doctors: getCommonDoctors('外科') },
    { id: 15, name: '肝胆外科', category: 'surgery', doctors: getCommonDoctors('肝胆外科') },
    { id: 16, name: '胰腺外科', category: 'surgery', doctors: getCommonDoctors('胰腺外科') },
    { id: 17, name: '麻醉与围术期医学科', category: 'surgery', doctors: getCommonDoctors('麻醉与围术期医学科') },
    { id: 18, name: '骨科', category: 'surgery', doctors: getCommonDoctors('骨科') },
    { id: 19, name: '胸外科', category: 'surgery', doctors: getCommonDoctors('胸外科') },
    { id: 20, name: '心脏大血管外科', category: 'surgery', doctors: getCommonDoctors('心脏大血管外科') },
    { id: 21, name: '普通外科', category: 'surgery', doctors: getCommonDoctors('普通外科') },
    { id: 22, name: '泌尿外科', category: 'surgery', doctors: getCommonDoctors('泌尿外科') },
    { id: 23, name: '神经外科', category: 'surgery', doctors: getCommonDoctors('神经外科') },
    { id: 24, name: '整形烧伤科', category: 'surgery', doctors: getCommonDoctors('整形烧伤科') },
    { id: 25, name: '耳鼻咽喉科', category: 'surgery', doctors: getCommonDoctors('耳鼻咽喉科') },
    { id: 26, name: '眼科', category: 'surgery', doctors: getCommonDoctors('眼科') },
    { id: 27, name: '口腔科', category: 'surgery', doctors: getCommonDoctors('口腔科') },
    { id: 28, name: '消化内镜科', category: 'surgery', doctors: getCommonDoctors('消化内镜科') },
    
    // 老年医学系列
    { id: 29, name: '老年医学科', category: 'geriatric', doctors: getCommonDoctors('老年医学科') },
    { id: 30, name: '老年ICU', category: 'geriatric', doctors: getCommonDoctors('老年ICU') },
    { id: 31, name: '老年肾科', category: 'geriatric', doctors: getCommonDoctors('老年肾科') },
    { id: 32, name: '老年心血管科', category: 'geriatric', doctors: getCommonDoctors('老年心血管科') },
    { id: 33, name: '老年呼吸科', category: 'geriatric', doctors: getCommonDoctors('老年呼吸科') },
    { id: 34, name: '老年神经内科', category: 'geriatric', doctors: getCommonDoctors('老年神经内科') },
    { id: 35, name: '老年血液科', category: 'geriatric', doctors: getCommonDoctors('老年血液科') },
    { id: 36, name: '老年消化科', category: 'geriatric', doctors: getCommonDoctors('老年消化科') },
    { id: 37, name: '老年内分泌科', category: 'geriatric', doctors: getCommonDoctors('老年内分泌科') },
    { id: 38, name: '老年诊疗体检中心', category: 'geriatric', doctors: getCommonDoctors('老年诊疗体检中心') },
    { id: 39, name: '老年肿瘤科', category: 'geriatric', doctors: getCommonDoctors('老年肿瘤科') },
    
    // 妇儿科系列
    { id: 40, name: '妇儿科', category: 'obgyn', doctors: getCommonDoctors('妇儿科') },
    { id: 41, name: '妇科', category: 'obgyn', doctors: getCommonDoctors('妇科') },
    { id: 42, name: '产科', category: 'obgyn', doctors: getCommonDoctors('产科') },
    { id: 43, name: '妇女保健科', category: 'obgyn', doctors: getCommonDoctors('妇女保健科') },
    { id: 44, name: '生殖医学科', category: 'obgyn', doctors: getCommonDoctors('生殖医学科') },
    { id: 45, name: '计划生育科', category: 'obgyn', doctors: getCommonDoctors('计划生育科') },
    { id: 46, name: '儿科', category: 'obgyn', doctors: getCommonDoctors('儿科') },
    { id: 47, name: '小儿胸心外科', category: 'obgyn', doctors: getCommonDoctors('小儿胸心外科') },
    { id: 48, name: '儿童保健科', category: 'obgyn', doctors: getCommonDoctors('儿童保健科') },
    { id: 49, name: '乳腺病科', category: 'obgyn', doctors: getCommonDoctors('乳腺病科') },
    { id: 50, name: '妇幼心脏科', category: 'obgyn', doctors: getCommonDoctors('妇幼心脏科') },
    
    // 其他科室
    { id: 51, name: '门急诊', category: 'other', doctors: getCommonDoctors('门急诊') },
    { id: 52, name: '急诊与危重症医学科', category: 'other', doctors: getCommonDoctors('急诊与危重症医学科') },
    { id: 53, name: '中医科', category: 'other', doctors: getCommonDoctors('中医科') },
    { id: 54, name: '针灸科', category: 'other', doctors: getCommonDoctors('针灸科') },
    { id: 55, name: '临床心理科', category: 'other', doctors: getCommonDoctors('临床心理科') },
    
    // 医技类科室
    { id: 56, name: '药学部', category: 'technical', doctors: getCommonDoctors('药学部') },
    { id: 57, name: '检验学部', category: 'technical', doctors: getCommonDoctors('检验学部') },
    { id: 58, name: '放射科', category: 'technical', doctors: getCommonDoctors('放射科') },
    { id: 59, name: '介入放射科', category: 'technical', doctors: getCommonDoctors('介入放射科') },
    { id: 60, name: '超声诊断科', category: 'technical', doctors: getCommonDoctors('超声诊断科') },
    { id: 61, name: '病理学部', category: 'technical', doctors: getCommonDoctors('病理学部') },
    { id: 62, name: '核医学科', category: 'technical', doctors: getCommonDoctors('核医学科') },
    { id: 63, name: '营养科', category: 'technical', doctors: getCommonDoctors('营养科') },
    { id: 64, name: '输血科', category: 'technical', doctors: getCommonDoctors('输血科') },
    { id: 65, name: '放射治疗科', category: 'technical', doctors: getCommonDoctors('放射治疗科') }
  ];
  
  // 为每个科室生成常见医生的辅助函数
  function getCommonDoctors(departmentName) {
    const doctorTitles = ['主任医师', '副主任医师', '主治医师', '住院医师'];
    const lastNames = ['王', '李', '张', '刘', '陈', '杨', '赵', '周', '吴', '郑', '孙', '钱', '冯', '马', '朱'];
    const doctors = [];
    
    // 为每个科室随机生成3-5名医生
    const doctorCount = Math.floor(Math.random() * 3) + 3;
    
    for (let i = 0; i < doctorCount; i++) {
      const nameIndex = Math.floor(Math.random() * lastNames.length);
      const titleIndex = Math.floor(Math.random() * doctorTitles.length);
      const id = departmentName.charCodeAt(0) * 100 + i;
      
      doctors.push({
        id,
        name: `${lastNames[nameIndex]}医生`,
        title: doctorTitles[titleIndex],
        specialty: departmentName,
        available: Math.random() > 0.2 // 80%的医生是可用的
      });
    }
    
    // 确保每个科室至少有一名可用医生
    if (!doctors.some(doctor => doctor.available)) {
      doctors[0].available = true;
    }
    
    return doctors;
  };
  
  // 当前选择的科室分类
  const [currentCategory, setCurrentCategory] = useState('internal');
  
  // 推荐科室（基于聊天内容）
  const [recommendedDepartments, setRecommendedDepartments] = useState([
    {
      id: 1,
      name: '内科',
      matchRate: '92%'
    }
  ]);
  
  const messageEndRef = useRef(null);
  
  // 自动滚动到最新消息
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  // 根据推荐科室更新当前科室
  useEffect(() => {
    if (recommendedDepartments.length > 0 && !currentDepartment) {
      const recommended = recommendedDepartments[0];
      const fullDepartment = allDepartments.find(dept => dept.name === recommended.name);
      setCurrentDepartment(fullDepartment);
    }
  }, [recommendedDepartments]);
  
  // 调用AI模型的API获取响应
  const fetchAIResponse = async (userInput) => {
    try {
      // 如果处于后备模式或者有较近的服务不可用记录，直接使用本地模拟响应
      if (aiServiceStatus.fallbackMode || 
          (aiServiceStatus.lastChecked && 
           !aiServiceStatus.available && 
           (Date.now() - aiServiceStatus.lastChecked) < 5 * 60 * 1000)) { // 5分钟内
        console.log("使用本地模拟响应模式");
        return await useLocalAIResponse(userInput);
      }
      
      // 设置超时
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error("请求超时")), 30000); // 30秒超时
      });
      
      // 创建fetch请求
      const fetchPromise = fetch(
        "http://192.168.43.173:7860/api/v1/run/3304b449-ebe0-4c28-86a4-59f446826cd4?stream=false",
        {
          method: "POST",
          headers: {
            "Authorization": "Bearer sk-bzN0DhmQ40kWaZ-8tKlGnC3c7Utrr9sjswtdiSgxZMY",
            "Content-Type": "application/json",
            "x-api-key": "sk-bzN0DhmQ40kWaZ-8tKlGnC3c7Utrr9sjswtdiSgxZMY",
            "Access-Control-Allow-Origin": "*"
          },
          body: JSON.stringify({
            input_value: userInput, 
            output_type: "chat",
            input_type: "chat"
          }),
        }
      );
      
      // 竞争超时和响应
      const response = await Promise.race([fetchPromise, timeoutPromise]);
      
      // 处理响应
      if (!response.ok) {
        throw new Error(`API响应错误: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log('收到AI响应数据:', data);
      
      // 移除临时的"思考中"消息
      setMessages(prev => prev.filter(msg => !msg.temporary));
      
      // 标记AI服务可用
      setAiServiceStatus({
        available: true,
        lastChecked: Date.now(),
        error: null,
        fallbackMode: false
      });
      
      let aiResponseText = extractAIResponse(data);
      
      const aiMessage = {
        id: Date.now(),
        text: aiResponseText,
        sender: 'ai',
        timestamp: new Date().toISOString(), // 添加时间戳
        isLocalResponse: false // 确保标记为非本地响应
      };
      
      setMessages(prev => [...prev, aiMessage]);
      
      // 分析回复，提取科室信息
      let department = "全科诊室";
      let matchRate = "80%";
      
      // 检查回复文本中是否包含科室关键词
      const deptKeywords = [
        { keywords: ["内科", "心脏", "肺", "胃", "呼吸", "消化", "头痛", "心血管", "神经内科"], dept: "内科", rate: "92%" },
        { keywords: ["外科", "骨折", "外伤", "手术", "伤口", "骨科", "外部"], dept: "外科", rate: "95%" },
        { keywords: ["妇科", "妇产科", "产科", "月经", "孕期", "分娩", "妇女"], dept: "妇科", rate: "93%" },
        { keywords: ["儿科", "儿童", "孩子", "婴儿", "新生儿", "小孩"], dept: "儿科", rate: "90%" }
      ];
      
      for (const deptInfo of deptKeywords) {
        if (deptInfo.keywords.some(keyword => aiResponseText.includes(keyword))) {
          department = deptInfo.dept;
          matchRate = deptInfo.rate;
          console.log(`根据关键词匹配到科室: ${department}, 匹配度: ${matchRate}`);
          break;
        }
      }
      
      return {
        text: aiResponseText,
        department: department,
        matchRate: matchRate
      };
      
    } catch (error) {
      console.error('获取AI响应失败:', error);
      console.log("切换到本地模拟响应模式");
      
      // 标记AI服务不可用
      setAiServiceStatus({
        available: false,
        lastChecked: Date.now(),
        error: error.message,
        fallbackMode: true
      });
      
      // 移除临时的"思考中"消息
      setMessages(prev => prev.filter(msg => !msg.temporary));
      
      // 添加提示消息，告知用户当前使用本地模式
      const fallbackNotice = {
        id: Date.now(),
        text: "注意：由于AI服务连接问题，我们暂时使用本地智能回答。",
        sender: 'system',
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, fallbackNotice]);
      
      // 使用本地模拟响应作为后备
      return await useLocalAIResponse(userInput);
    } finally {
      setIsTyping(false);
    }
  };
  
  // 使用本地AI响应并添加到聊天记录
  const useLocalAIResponse = async (userInput) => {
    // 获取本地回答
    const localResponse = getLocalAIResponse(userInput);
    
    // 添加本地回答到聊天记录
    const localAiMessage = {
      id: Date.now(),
      text: localResponse.text,
      sender: 'ai',
      timestamp: new Date().toISOString(),
      isLocalResponse: true // 确保标记为本地响应
    };
    
    setMessages(prev => [...prev, localAiMessage]);
    
    return localResponse;
  };
  
  // 本地模拟AI响应
  const getLocalAIResponse = (query) => {
    console.log("使用本地模拟响应:", query);
    
    // 内科症状关键词
    if (query.includes('头痛') || query.includes('头晕') || 
        query.includes('胸痛') || query.includes('心脏') || 
        query.includes('咳嗽') || query.includes('呼吸困难') ||
        query.includes('胃痛') || query.includes('腹痛') ||
        query.includes('恶心') || query.includes('呕吐') ||
        query.includes('发热') || query.includes('发烧') ||
        query.includes('感冒')) {
      return {
        text: '您描述的症状可能与内科疾病相关。可能需要进一步的检查来确定具体原因。建议您及时就医，我已为您推荐相关科室和医生。请注意，这只是初步判断，具体诊断需要医生面诊。',
        department: '内科',
        matchRate: '92%'
      };
    } 
    // 外科症状关键词
    else if (query.includes('骨折') || query.includes('扭伤') || 
             query.includes('外伤') || query.includes('伤口') || 
             query.includes('肿块') || query.includes('手术') ||
             query.includes('骨头') || query.includes('关节')) {
      return {
        text: '您的症状涉及外伤或骨骼问题，建议您尽快前往外科就诊。外科医生将对您进行详细检查和治疗。我已为您推荐相关科室和医生。',
        department: '外科',
        matchRate: '95%'
      };
    } 
    // 妇科症状关键词
    else if (query.includes('孕') || query.includes('月经') || 
             query.includes('妇科') || query.includes('白带') || 
             query.includes('乳房') || query.includes('宫颈') ||
             query.includes('卵巢') || query.includes('产后')) {
      return {
        text: '根据您的描述，您的情况可能与妇科相关。建议您前往妇科就诊，进行专业检查。我已为您推荐相关科室和医生。',
        department: '妇科',
        matchRate: '93%'
      };
    } 
    // 儿科症状关键词
    else if (query.includes('小孩') || query.includes('孩子') || 
             query.includes('儿童') || query.includes('婴儿') || 
             query.includes('幼儿') || query.includes('新生儿')) {
      return {
        text: '根据您的描述，您的孩子可能需要儿科医生的诊断。儿科医生专门处理儿童的健康问题。我已为您推荐相关科室和医生。',
        department: '儿科',
        matchRate: '90%'
      };
    } 
    // 默认全科
    else {
      return {
        text: '感谢您的描述。根据您提供的信息，我难以给出高拟合度的科室推荐。建议您先到全科门诊就诊，由全科医生进行初步诊断后再决定是否转诊到专科。我已为您推荐相关医生。',
        department: '全科诊室',
        matchRate: '80%'
      };
    }
  };
  
  // 发送消息
  const handleSendMessage = async () => {
    if (!inputValue.trim()) {
      alert('请输入问题');
      return;
    }
    
    // 检查用户信息是否已完成
    if (!hasCompleteUserInfo()) {
      // 打开个人信息填写模态框
      alert('请完善您的个人信息');
      setShowUserInfoModal(true);
      return;
    }
    
    // 格式化用户消息
    const userMessage = {
      id: Date.now(),
      text: inputValue,
      sender: 'user',
      timestamp: new Date().toISOString() // 添加时间戳
    };
    
    // 添加到消息列表
    setMessages(prev => [...prev, userMessage]);
    
    // 清空输入框
    setInputValue('');
    const textarea = document.getElementById('user-input');
    if (textarea) {
      textarea.style.height = 'auto';
    }
    
    // 显示输入中消息
    const loadingMsg = {
      id: Date.now() + 1,
      text: '正在思考中...',
      sender: 'system',
      temporary: true // 标记为临时消息
    };
    setMessages(prev => [...prev, loadingMsg]);
    
    // 保存用户提问内容
    const question = inputValue;
    
    // 设置输入中状态
    setIsTyping(true);
    
    try {
      // 调用AI API获取响应
      const response = await fetchAIResponse(question);
      
      // 不需要在这里添加AI消息，因为fetchAIResponse或useLocalAIResponse已经添加了
      
      // 更新推荐科室
      if (response && response.department) {
        const newRecommendation = {
          id: allDepartments.find(dept => dept.name === response.department)?.id || 1,
          name: response.department,
          matchRate: response.matchRate || '90%'
        };
        
        setRecommendedDepartments([newRecommendation]);
        
        // 如果还没有选择科室，就自动选择推荐的科室
        if (!currentDepartment) {
          const recommendedDept = allDepartments.find(dept => dept.name === response.department);
          if (recommendedDept) {
            setCurrentDepartment(recommendedDept);
          }
        }
      }
    } catch (error) {
      console.error("处理消息失败:", error);
      
      // 添加错误消息
      const errorResponse = {
        id: Date.now() + 1,
        text: "抱歉，我暂时无法回应。请稍后再试。",
        sender: 'ai',
        timestamp: new Date().toISOString()
      };
      
      setMessages(prev => [...prev, errorResponse]);
    } finally {
      setIsTyping(false);
    }
  };
  
  // 处理用户信息提交
  const handleUserInfoSubmit = (e) => {
    e.preventDefault();
    
    // 创建临时错误对象
    let tempErrors = {
      name: validateField('name', userInfo.name),
      phone: validateField('phone', userInfo.phone),
      idCard: validateField('idCard', userInfo.idCard)
    };
    
    // 更新错误状态
    setValidationErrors(tempErrors);
    
    // 检查是否有错误
    if (tempErrors.name || tempErrors.phone || tempErrors.idCard) {
      return; // 如果有任何错误，不提交表单
    }
    
    // 用户信息验证通过后关闭模态框
    setShowUserInfoModal(false);
    
    // 如果是新用户，添加欢迎消息
    if (messages.length === 1) {
      setMessages([...messages, {
        id: Date.now(),
        text: `${userInfo.name}您好，很高兴为您服务。`,
        sender: 'ai'
      }]);
    }
  };
  
  // 切换科室
  const handleDepartmentChange = (department) => {
    if (!department) {
      console.error('尝试切换到无效的科室');
      return;
    }
    
    console.log('切换科室:', department.name, '医生数量:', department.doctors?.length || 0);
    setCurrentDepartment(department);
    
    // 重置选择的医生
    setSelectedDoctor(null);
    
    // 如果科室有可用医生，自动选择第一个可用医生
    if (department.doctors && department.doctors.length > 0) {
      const availableDoctors = department.doctors.filter(doctor => doctor.available);
      if (availableDoctors.length > 0) {
        console.log('自动选择第一个可用医生:', availableDoctors[0].name);
      }
    }
  };
  
  // 选择医生
  const handleDoctorSelect = (doctor) => {
    if (doctor.available) {
      setSelectedDoctor(doctor);
    }
  };
  
  // 打开预约模态框
  const openRegistrationModal = () => {
    // 检查科室信息是否已选择
    if (!currentDepartment) {
      alert('请先选择一个科室');
      return;
    }
    
    if (!selectedDoctor) {
      alert('请先选择一位医生');
      return;
    }
    
    // 检查用户个人信息是否完整
    if (!userInfo.name || !userInfo.phone || !userInfo.idCard) {
      alert('请先完善个人信息');
      setShowUserInfoModal(true);
      return;
    }
    
    setShowModal(true);
  };
  
  // 处理预约提交
  const handleRegistrationSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const appointmentDateStr = formData.get('appointmentDate');
    
    if (!selectedDoctor) {
      alert('请先选择医生');
      return;
    }

    if (!appointmentDateStr) {
      alert('请选择预约日期');
      return;
    }
    
    // 再次检查用户信息是否完整
    if (!userInfo.name || !userInfo.phone || !userInfo.idCard) {
      alert('个人信息不完整，请先完善个人信息');
      setShowModal(false);
      setShowUserInfoModal(true);
      return;
    }
    
    // 检查科室信息是否存在
    if (!currentDepartment) {
      alert('请先选择科室');
      setShowModal(false);
      return;
    }

    try {
      // 将日期字符串转换为正确的格式
      const appointmentDate = new Date(appointmentDateStr);
      
      // 准备聊天记录 - 确保去除临时消息并适当序列化
      const filteredMessages = messages.filter(msg => msg.temporary !== true);
      console.log('过滤后的消息数量:', filteredMessages.length);
      
      // 确保每条消息都有基本必要字段，避免序列化问题
      const normalizedMessages = filteredMessages.map(msg => ({
        id: msg.id || Date.now(),
        text: msg.text || '',
        sender: msg.sender || 'system',
        timestamp: msg.timestamp || new Date().toISOString(),
        isLocalResponse: msg.isLocalResponse || false // 保留本地响应标记
      }));
      
      // 将聊天记录转换为JSON字符串
      const chatHistoryJson = JSON.stringify(normalizedMessages);
      console.log('聊天记录JSON长度:', chatHistoryJson.length);
      console.log('聊天记录JSON前100个字符:', chatHistoryJson.substring(0, 100));
      
      // 准备提交的数据
      const appointmentData = {
        patientName: userInfo.name,
        symptoms: inputValue || '未描述症状',
        registrationTime: new Date().toISOString(),
        appointmentDate: appointmentDate.toISOString(),
        departmentId: currentDepartment.id,
        departmentName: currentDepartment.name || '未知科室',
        doctorId: selectedDoctor.id,
        doctorName: selectedDoctor.name || '未知医生',
        status: '待诊断',
        chatHistory: chatHistoryJson
      };
      
      console.log('提交的数据:', appointmentData);
      console.log('chatHistory字段长度:', appointmentData.chatHistory.length);

      // 保存挂号信息到后端
      const response = await axios.post(getApiUrl(API_PATHS.APPOINTMENTS), appointmentData);

      console.log('挂号成功:', response.data);
      
      // 验证响应中是否包含聊天记录
      if(response.data.chatHistory) {
        console.log('响应包含chatHistory字段，长度:', response.data.chatHistory.length);
      } else {
        console.warn('响应中不包含chatHistory字段');
      }

      // 重置表单
      setUserInfo({
        name: '',
        phone: '',
        idCard: ''
      });
      setInputValue('');
      setSelectedDoctor(null);
      setCurrentDepartment(null);
      setShowModal(false);

      alert('挂号成功！');
      // 刷新网页到主入口
      window.location.href = '/';
    } catch (error) {
      console.error('挂号失败:', error);
      let errorMessage = '挂号失败，请稍后重试';
      if (error.response) {
        console.error('错误响应:', error.response.data);
        errorMessage = `挂号失败: ${error.response.data}`;
      } else {
        errorMessage = `挂号失败: ${error.message}`;
      }
      alert(errorMessage);
    }
  };
  
  // 自动调整输入框高度
  const handleInputChange = (e) => {
    setInputValue(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px';
  };
  
  // 处理按键事件（按Enter发送消息）
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };
  
  // 处理用户信息输入变化
  const handleUserInfoChange = (e) => {
    const { name, value } = e.target;
    setUserInfo(prev => ({
      ...prev,
      [name]: value
    }));
    
    // 实时验证输入
    const error = validateField(name, value);
    setValidationErrors(prev => ({ ...prev, [name]: error }));
  };

  // 检查是否已填写个人信息的函数
  const hasCompleteUserInfo = () => {
    return userInfo.name && userInfo.phone && userInfo.idCard;
  };

  // 处理用户信息表单字段验证
  const validateField = (name, value) => {
    let error = '';
    
    switch (name) {
      case 'name':
        if (!value.trim()) {
          error = '请输入您的姓名';
        }
        break;
      case 'phone':
        const phoneRegex = /^1[3-9]\d{9}$/;
        if (!phoneRegex.test(value)) {
          error = '请输入有效的11位手机号码';
        }
        break;
      case 'idCard':
        const idCardRegex = /(^\d{15}$)|(^\d{18}$)|(^\d{17}(\d|X|x)$)/;
        if (!idCardRegex.test(value)) {
          error = '请输入有效的身份证号码';
        }
        break;
      default:
        break;
    }
    
    return error;
  };

  // 测试AI连接
  const testAIConnection = async () => {
    setTestingConnection(true);
    try {
      const apiUrl = "http://192.168.43.173:7860/api/v1/run/3304b449-ebe0-4c28-86a4-59f446826cd4?stream=false";
      const apiKey = "sk-bzN0DhmQ40kWaZ-8tKlGnC3c7Utrr9sjswtdiSgxZMY";
      
      const testMessage = {
        id: Date.now(),
        text: "正在测试与AI服务器的连接...",
        sender: 'system'
      };
      setMessages(prev => [...prev, testMessage]);
      
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "Access-Control-Allow-Origin": "*"
        },
        body: JSON.stringify({
          input_value: "测试连接", 
          output_type: "chat",
          input_type: "chat"
        }),
      });
      
      if (!response.ok) {
        throw new Error(`API响应错误: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json(); // 获取并检查返回数据
      console.log("测试连接返回数据:", data);
      
      // 尝试从响应中提取文本，验证响应格式
      let responseText = "";
      try {
        if (data.content) {
          responseText = data.content;
        } else if (data.response) {
          responseText = data.response;
        } else if (data.output) {
          responseText = data.output;
        } else if (data.data) {
          responseText = typeof data.data === 'string' ? data.data : JSON.stringify(data.data);
        } else if (typeof data === 'string') {
          responseText = data;
        } else if (Array.isArray(data) && data.length > 0) {
          const firstItem = data[0];
          responseText = typeof firstItem === 'string' ? firstItem : JSON.stringify(firstItem);
        } 
        // 处理Flowise API响应格式
        else if (data.session_id && data.outputs && Array.isArray(data.outputs)) {
          console.log("测试连接: 检测到Flowise格式响应");
          // 遍历outputs找到消息内容
          for (const output of data.outputs) {
            if (output.outputs && Array.isArray(output.outputs)) {
              for (const innerOutput of output.outputs) {
                if (innerOutput.results && innerOutput.results.message) {
                  const message = innerOutput.results.message;
                  // 提取文本，保留<think>标签内的内容
                  responseText = message.text || message.data?.text || '';
                  break;
                }
              }
            }
            // 尝试从messages数组中获取
            if (!responseText && output.messages && Array.isArray(output.messages)) {
              for (const message of output.messages) {
                if (message.message) {
                  // 保留<think>标签内的内容
                  responseText = message.message;
                  console.log("从messages数组中提取到文本:", responseText);
                  break;
                }
              }
            }
          }
        }
        else if (typeof data === 'object') {
          responseText = data.text || data.message || JSON.stringify(data);
        }
      } catch (e) {
        console.warn("提取响应文本时出错，但连接仍成功:", e);
      }
      
      // 连接成功
      setAiServiceStatus({
        available: true,
        lastChecked: Date.now(),
        error: null,
        fallbackMode: false
      });
      
      const successMessage = {
        id: Date.now() + 1,
        text: `与AI服务器连接成功！您可以正常使用AI诊断功能。${responseText ? `\n\n服务返回: ${responseText.substring(0, 100)}${responseText.length > 100 ? '...' : ''}` : ''}`,
        sender: 'system'
      };
      setMessages(prev => [...prev, successMessage]);
      
    } catch (error) {
      console.error("测试AI连接失败:", error);
      
      // 连接失败
      setAiServiceStatus({
        available: false,
        lastChecked: Date.now(),
        error: error.message,
        fallbackMode: true
      });
      
      const errorMessage = {
        id: Date.now() + 1,
        text: `连接AI服务器失败: ${error.message}。将使用本地模式进行诊断。`,
        sender: 'system'
      };
      setMessages(prev => [...prev, errorMessage]);
      
    } finally {
      setTestingConnection(false);
    }
  };

  // 提取AI响应文本函数
  const extractAIResponse = (data) => {
    try {
      console.log("解析AI响应数据:", data);
      
      // 检查各种可能的数据结构
      if (data.content) {
        return data.content;
      } else if (data.response) {
        return data.response;
      } else if (data.output) {
        return data.output;
      } else if (data.data) {
        return typeof data.data === 'string' ? data.data : JSON.stringify(data.data);
      } else if (typeof data === 'string') {
        return data;
      } else if (Array.isArray(data) && data.length > 0) {
        // 如果是数组，尝试从第一个元素获取
        const firstItem = data[0];
        if (typeof firstItem === 'string') {
          return firstItem;
        } else if (firstItem && typeof firstItem === 'object') {
          return firstItem.text || firstItem.content || firstItem.message || JSON.stringify(firstItem);
        } else {
          return JSON.stringify(data);
        }
      } 
      // 处理Flowise API响应格式
      else if (data.session_id && data.outputs && Array.isArray(data.outputs)) {
        console.log("检测到Flowise格式响应");
        // 遍历outputs找到消息内容
        for (const output of data.outputs) {
          if (output.outputs && Array.isArray(output.outputs)) {
            for (const innerOutput of output.outputs) {
              if (innerOutput.results && innerOutput.results.message) {
                const message = innerOutput.results.message;
                // 提取文本，保留<think>标签内的内容
                return message.text || message.data?.text || '';
              }
            }
          }
          // 尝试从messages数组中获取
          if (output.messages && Array.isArray(output.messages)) {
            for (const message of output.messages) {
              if (message.message) {
                let text = message.message;
                if (text.includes('<think>') && text.includes('</think>')) {
                  text = text.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
                }
                return text;
              }
            }
          }
        }
      }
      else if (typeof data === 'object') {
        // 尝试所有可能的属性名
        return data.text || data.message || data.answer || data.result || data.generated_text || JSON.stringify(data);
      } 
      
      return "收到回复，但无法解析内容。请尝试重新描述症状。";
    } catch (e) {
      console.error("解析响应数据出错:", e);
      return "解析响应时出错，请重新尝试。";
    }
  };

  return (
    <div className="consult-container single-panel">
      {/* 左侧聊天窗口 - 已完全禁用AI智能问诊 */}
      {/* <div className="chat-main">
        <div className="chat-header">
          <h2>AI智能问诊</h2>
          <p>请描述您的症状，获取专业建议</p>
          <div className={`ai-status ${aiServiceStatus.available ? 'available' : 'unavailable'}`}>
            <span className="status-indicator"></span>
            <span className="status-text">
              {aiServiceStatus.available ? 'AI模型已连接' : '使用本地模式'}
            </span>
            <button 
              className="test-connection-btn"
              onClick={testAIConnection}
              disabled={testingConnection}
            >
              {testingConnection ? '测试中...' : '测试连接'}
            </button>
          </div>
        </div>
        
        <div className="message-flow">
          {messages.map(message => {
            // 处理<think>标签内容
            let displayText = message.text || '';
            let thinkContent = null;
            
            if (typeof displayText === 'string' && displayText.includes('<think>') && displayText.includes('</think>')) {
              const thinkMatch = displayText.match(/<think>([\s\S]*?)<\/think>/);
              if (thinkMatch && thinkMatch[1]) {
                // 提取think内容和剩余文本
                thinkContent = thinkMatch[1].trim();
                displayText = displayText.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
              }
            }
            
            const isLocalAI = message.sender === 'ai' && (message.isLocalResponse || (typeof message.text === 'string' && message.text.includes('[本地AI回答]')));
            const messageClassName = `message ${message.sender}${isLocalAI ? ' local-ai' : ''}`;
            
            return (
              <div 
                key={message.id} 
                className={messageClassName}
              >
                <div className="message-content">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{displayText}</ReactMarkdown>
                
                  {thinkContent && (
                    <details className="think-content" style={{ marginTop: '8px' }}>
                      <summary className="think-title" style={{ cursor: 'pointer', fontWeight: 600 }}>AI思考过程（展开/收起）</summary>
                      <div className="think-text" style={{ marginTop: '6px' }}>
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{thinkContent}</ReactMarkdown>
                      </div>
                    </details>
                  )}
                </div>
              </div>
            );
          })}
          
          {isTyping && (
            <div className="typing-indicator">
              <span className="typing-dot"></span>
              <span className="typing-dot"></span>
              <span className="typing-dot"></span>
            </div>
          )}
          
          <div ref={messageEndRef} />
        </div>
        
        <div className="input-group">
          <textarea 
            className="chat-input"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="请描述您的症状..."
            rows={1}
          />
          <button 
            className="send-btn" 
            onClick={handleSendMessage}
            disabled={!inputValue.trim()}
          >
            <span>发送</span>
          </button>
        </div>
      </div> */}
      
      {/* AI智能问诊已禁用提示 - 也注释掉 */}
      {/* <div className="chat-main disabled-notice">
        <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>
          <h2>AI智能问诊功能已暂停</h2>
          <p>您可以通过右侧面板直接选择科室进行挂号预约</p>
        </div>
      </div> */}
      
      {/* 推荐面板 - 现在占满整个界面 */}
      <div className="recommendation-panel full-width">
        <div className="recommendation-header">
          <h2>推荐诊室</h2>
        </div>
        
        <div className="recommendation-content">
          {/* 推荐科室信息 */}
          {recommendedDepartments.map(department => (
            <div key={department.id} className="department-card">
              <h3>{department.name}</h3>
              <div className="match-rate">匹配度: <span>{department.matchRate}</span></div>
            </div>
          ))}
          
          {/* 科室分类选择器 */}
          <div className="department-category-selector">
            <h3>科室分类</h3>
            <div className="department-categories">
              {departmentCategories.map(category => (
                <button
                  key={category.id}
                  className={`category-btn ${currentCategory === category.id ? 'active' : ''}`}
                  onClick={() => setCurrentCategory(category.id)}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>
          
          {/* 科室选择器 */}
          <div className="department-selector">
            <h3>选择科室</h3>
            <div className="department-scrollable-list">
              {allDepartments
                .filter(dept => dept.category === currentCategory)
                .map(dept => (
                  <div 
                    key={dept.id}
                    className={`department-item ${currentDepartment?.id === dept.id ? 'selected' : ''}`}
                    onClick={() => handleDepartmentChange(dept)}
                  >
                    {dept.name}
                  </div>
                ))
              }
            </div>
          </div>
          
          {/* 医生列表 */}
          {currentDepartment && (
            <div className="doctors-list">
              <h3>可挂号医生</h3>
              {currentDepartment.doctors.map(doctor => (
                <div 
                  key={doctor.id} 
                  className={`doctor-item ${!doctor.available ? 'unavailable' : ''} ${selectedDoctor?.id === doctor.id ? 'selected' : ''}`}
                  onClick={() => handleDoctorSelect(doctor)}
                >
                  <div className="doctor-info">
                    <h4>{doctor.name}</h4>
                    <p>{doctor.title} | {doctor.specialty}</p>
                  </div>
                  <div className="doctor-status">
                    {doctor.available ? '可挂号' : '已约满'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        
        <div className="recommendation-footer">
          <button 
            className="register-btn"
            onClick={openRegistrationModal}
            disabled={!selectedDoctor}
          >
            {selectedDoctor ? `预约 ${selectedDoctor.name}` : '请先选择医生'}
          </button>
        </div>
      </div>
      
      {/* 个人信息填写模态框 */}
      <div className={`modal-mask ${showUserInfoModal ? '' : 'hidden'}`} style={{display: showUserInfoModal ? 'flex' : 'none'}}>
        <div className="modal-content">
          <button 
            className="close-modal-btn" 
            onClick={() => {
              if (hasCompleteUserInfo()) {
                setShowUserInfoModal(false);
              } else {
                alert('请完善个人信息后再关闭');
              }
            }}
          >×</button>
          <h2 className="modal-title">个人信息表单</h2>
          <form onSubmit={handleUserInfoSubmit}>
            <div className="input-field">
              <label>姓名 <span className="required-mark">*</span></label>
              <input 
                type="text" 
                name="name" 
                value={userInfo.name} 
                onChange={handleUserInfoChange} 
                required 
                placeholder="请输入您的真实姓名"
                className={validationErrors.name ? 'input-error' : ''}
              />
              {validationErrors.name && <p className="error-message">{validationErrors.name}</p>}
            </div>
            <div className="input-field">
              <label>手机号码 <span className="required-mark">*</span></label>
              <input 
                type="tel" 
                name="phone" 
                value={userInfo.phone} 
                onChange={handleUserInfoChange} 
                required 
                placeholder="请输入11位手机号码"
                pattern="^1[3-9]\d{9}$"
                title="请输入有效的11位手机号码"
                className={validationErrors.phone ? 'input-error' : ''}
              />
              {validationErrors.phone && <p className="error-message">{validationErrors.phone}</p>}
            </div>
            <div className="input-field">
              <label>身份证号 <span className="required-mark">*</span></label>
              <input 
                type="text" 
                name="idCard" 
                value={userInfo.idCard} 
                onChange={handleUserInfoChange} 
                required 
                placeholder="请输入18位身份证号码"
                pattern="(^\d{15}$)|(^\d{18}$)|(^\d{17}(\d|X|x)$)"
                title="请输入有效的身份证号码"
                className={validationErrors.idCard ? 'input-error' : ''}
              />
              {validationErrors.idCard && <p className="error-message">{validationErrors.idCard}</p>}
            </div>
            <div className="modal-footer">
              <p className="privacy-notice">您的信息仅用于预约挂号，我们将保护您的隐私安全</p>
              <button 
                type="submit" 
                className={`submit-btn ${!hasCompleteUserInfo() || validationErrors.name || validationErrors.phone || validationErrors.idCard ? 'submit-btn-disabled' : ''}`}
                disabled={!hasCompleteUserInfo() || validationErrors.name || validationErrors.phone || validationErrors.idCard}
              >
                确认提交
              </button>
            </div>
          </form>
        </div>
      </div>
      
      {/* 挂号预约模态框 */}
      <div className={`modal-mask ${showModal ? '' : 'hidden'}`} style={{display: showModal ? 'flex' : 'none'}}>
        <div className="modal-content">
          <h2>预约挂号</h2>
          <div className="appointment-info">
            <div className="info-item">
              <span className="label">姓名：</span>
              <span className="value">{userInfo.name}</span>
            </div>
            <div className="info-item">
              <span className="label">手机号码：</span>
              <span className="value">{userInfo.phone}</span>
            </div>
            <div className="info-item">
              <span className="label">科室：</span>
              <span className="value">{currentDepartment?.name}</span>
            </div>
            <div className="info-item">
              <span className="label">医生：</span>
              <span className="value">{selectedDoctor?.name}</span>
            </div>
          </div>
          <form onSubmit={handleRegistrationSubmit}>
            <div className="input-field">
              <label>预约日期</label>
              <input 
                type="date" 
                name="appointmentDate" 
                required 
                min={new Date().toISOString().split('T')[0]} 
                placeholder="请选择预约日期"
                oninvalid="this.setCustomValidity(' ')"
                className="custom-date-input"
                style={{ position: 'relative' }} // 添加定位上下文
              />
            </div>
            <button type="submit" className="submit-btn">确认预约</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PatientConsultation;