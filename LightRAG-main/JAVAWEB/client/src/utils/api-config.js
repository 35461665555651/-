/**
 * API配置工具
 * 根据当前主机名自动选择合适的API基础URL
 */

import axios from 'axios';

// 获取API基础URL
export const getApiBaseUrl = () => {
  const hostname = window.location.hostname;
  const baseUrl = hostname === 'localhost' 
    ? 'http://localhost:8080'
    : `http://${hostname}:8080`;
  
  console.log(`[API] 使用API服务器: ${baseUrl}`);
  return baseUrl;
};

// API路径常量
export const API_PATHS = {
  APPOINTMENTS: '/api/appointments',
  PRESCRIPTIONS: '/api/prescriptions',
  MEDICINES: '/api/medicines'
};

// 创建完整的API URL
export const getApiUrl = (path) => {
  return `${getApiBaseUrl()}${path}`;
};

// 创建带ID的API URL
export const getApiUrlWithId = (path, id) => {
  return `${getApiBaseUrl()}${path}/${id}`;
};

// 创建API请求包装器，添加错误处理
export const api = {
  get: async (url, config = {}) => {
    try {
      console.log(`[API] GET 请求: ${url}`);
      const response = await axios.get(url, config);
      return response.data;
    } catch (error) {
      console.error(`[API] GET 请求失败: ${url}`, error);
      throw error;
    }
  },
  
  post: async (url, data, config = {}) => {
    try {
      console.log(`[API] POST 请求: ${url}`);
      const response = await axios.post(url, data, config);
      return response.data;
    } catch (error) {
      console.error(`[API] POST 请求失败: ${url}`, error);
      throw error;
    }
  },
  
  put: async (url, data, config = {}) => {
    try {
      console.log(`[API] PUT 请求: ${url}`);
      const response = await axios.put(url, data, config);
      return response.data;
    } catch (error) {
      console.error(`[API] PUT 请求失败: ${url}`, error);
      throw error;
    }
  },
  
  delete: async (url, config = {}) => {
    try {
      console.log(`[API] DELETE 请求: ${url}`);
      const response = await axios.delete(url, config);
      return response.data;
    } catch (error) {
      console.error(`[API] DELETE 请求失败: ${url}`, error);
      throw error;
    }
  }
};