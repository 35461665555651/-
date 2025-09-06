const express = require('express');
const cors = require('cors');
const path = require('path');
const app = express();

// 基础中间件配置
app.use(cors());
app.use(express.json());

// 设置静态文件目录
app.use(express.static(path.join(__dirname, 'client', 'dist')));

// 路由处理
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'client', 'dist', 'index.html'));
});

app.get('/about', (req, res) => {
  res.sendFile(path.join(__dirname, 'client', 'dist', 'about.html'));
});

app.get('/contact', (req, res) => {
  res.sendFile(path.join(__dirname, 'client', 'dist', 'contact.html'));
});

// 健康检查接口
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

// 你的数据接口
app.get('/api/data', (req, res) => {
  res.json({ 
    message: "数据来自后端",
    timestamp: new Date().toISOString()
  });
});

// 统一错误处理
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('服务器内部错误');
});

// 启动服务器
const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0'; // 允许局域网访问

app.listen(PORT, HOST, () => {
  console.log(`服务运行中：http://${HOST}:${PORT}`);
  console.log(`局域网访问地址：http://[您的IP地址]:${PORT}`);
});