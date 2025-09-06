// 为浏览器环境提供Node.js的global对象
window.global = window;
// 提供process.env.NODE_ENV
window.process = window.process || {};
window.process.env = window.process.env || {};
window.process.env.NODE_ENV = 'production'; 