package com.hospital.service.impl;

import com.hospital.model.Appointment;
import com.hospital.repository.AppointmentRepository;
import com.hospital.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class NotificationServiceImpl implements NotificationService {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;
    
    @Autowired
    private AppointmentRepository appointmentRepository;

    @Override
    public void notifyAppointmentUpdate(Appointment appointment) {
        // 发送单个预约更新通知
        messagingTemplate.convertAndSend("/topic/appointment/" + appointment.getId(), appointment);
        
        // 同时更新整个队列
        notifyQueueUpdate();
    }

    @Override
    public void notifyQueueUpdate() {
        // 查询所有待诊断的预约
        List<Appointment> pendingAppointments = appointmentRepository.findByStatus("待诊断");
        
        // 发送队列更新通知
        Map<String, Object> response = new HashMap<>();
        response.put("type", "QUEUE_UPDATE");
        response.put("appointments", pendingAppointments);
        
        messagingTemplate.convertAndSend("/topic/appointments", response);
    }
} 