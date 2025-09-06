package com.hospital.service.impl;

import com.hospital.model.Appointment;
import com.hospital.repository.AppointmentRepository;
import com.hospital.service.AppointmentService;
import com.hospital.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AppointmentServiceImpl implements AppointmentService {

    @Autowired
    private AppointmentRepository appointmentRepository;
    
    @Autowired
    private NotificationService notificationService;

    @Override
    public Appointment createAppointment(Appointment appointment) {
        try {
            // 确保字段不为空
            if (appointment.getPatientName() == null || appointment.getPatientName().trim().isEmpty()) {
                throw new IllegalArgumentException("患者姓名不能为空");
            }
            
            if (appointment.getAppointmentDate() == null) {
                throw new IllegalArgumentException("预约日期不能为空");
            }
            
            if (appointment.getDepartmentId() == null) {
                throw new IllegalArgumentException("科室不能为空");
            }
            
            if (appointment.getDoctorId() == null) {
                throw new IllegalArgumentException("医生不能为空");
            }
            
            // 设置初始状态为待诊断
            appointment.setStatus("待诊断");
            
            Appointment savedAppointment = appointmentRepository.save(appointment);
            
            // 发送通知
            notificationService.notifyQueueUpdate();
            
            return savedAppointment;
        } catch (Exception e) {
            throw new RuntimeException("创建预约失败: " + e.getMessage(), e);
        }
    }

    @Override
    public List<Appointment> getPendingAppointments() {
        try {
            // 获取所有待诊断的预约
            return appointmentRepository.findByStatus("待诊断");
        } catch (Exception e) {
            throw new RuntimeException("获取待诊断预约列表失败", e);
        }
    }

    @Override
    public Appointment updateAppointment(Long id, Appointment appointment) {
        try {
            Appointment existingAppointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("预约不存在，ID: " + id));
            
            // 更新预约信息
            if (appointment.getStatus() != null) {
                existingAppointment.setStatus(appointment.getStatus());
            }
            
            if (appointment.getDiagnosis() != null) {
                existingAppointment.setDiagnosis(appointment.getDiagnosis());
            }
            
            if (appointment.getNotes() != null) {
                existingAppointment.setNotes(appointment.getNotes());
            }
            
            // 更新聊天记录
            if (appointment.getChatHistory() != null) {
                System.out.println("更新患者 " + existingAppointment.getPatientName() + " 的聊天记录，长度: " + 
                    appointment.getChatHistory().length() + " 字符");
                existingAppointment.setChatHistory(appointment.getChatHistory());
            }
            
            Appointment updatedAppointment = appointmentRepository.save(existingAppointment);
            
            // 发送通知
            notificationService.notifyAppointmentUpdate(updatedAppointment);
            
            return updatedAppointment;
        } catch (Exception e) {
            throw new RuntimeException("更新预约失败: " + e.getMessage(), e);
        }
    }
} 