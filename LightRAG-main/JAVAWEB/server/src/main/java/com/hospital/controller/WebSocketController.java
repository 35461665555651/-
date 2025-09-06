package com.hospital.controller;

import com.hospital.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;

import java.util.HashMap;
import java.util.Map;

@Controller
public class WebSocketController {

    @Autowired
    private NotificationService notificationService;

    @MessageMapping("/refresh-queue")
    @SendTo("/topic/queue-refresh")
    public Map<String, Object> refreshQueue() {
        // 发送队列更新通知
        notificationService.notifyQueueUpdate();
        
        // 返回确认消息
        Map<String, Object> response = new HashMap<>();
        response.put("type", "REFRESH_REQUEST");
        response.put("message", "刷新请求已处理");
        
        return response;
    }
} 