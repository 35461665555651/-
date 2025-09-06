package com.hospital.controller;

import com.hospital.dto.AppointmentDTO;
import com.hospital.model.Appointment;
import com.hospital.service.AppointmentService;
import org.springframework.beans.BeanUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*") // 允许所有来源访问
public class AppointmentController {

    private static final Logger logger = LoggerFactory.getLogger(AppointmentController.class);

    @Autowired
    private AppointmentService appointmentService;

    @PostMapping("/appointments")
    public ResponseEntity<?> createAppointment(@RequestBody AppointmentDTO appointmentDTO) {
        try {
            logger.info("创建预约请求: {}", appointmentDTO);
            
            // 添加聊天记录日志
            if (appointmentDTO.getChatHistory() != null) {
                logger.info("预约包含聊天记录，长度: {} 字符", appointmentDTO.getChatHistory().length());
            } else {
                logger.warn("预约不包含聊天记录");
            }
            
            Appointment appointment = new Appointment();
            BeanUtils.copyProperties(appointmentDTO, appointment);
            
            logger.info("转换后的实体: {}", appointment);
            
            Appointment newAppointment = appointmentService.createAppointment(appointment);
            AppointmentDTO responseDTO = new AppointmentDTO();
            BeanUtils.copyProperties(newAppointment, responseDTO);
            
            logger.info("创建预约成功: {}", responseDTO);
            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            logger.error("创建预约失败", e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("创建预约失败: " + e.getMessage());
        }
    }

    @GetMapping("/appointments")
    public ResponseEntity<?> getPendingAppointments() {
        try {
            logger.info("获取待诊断预约列表");
            List<Appointment> appointments = appointmentService.getPendingAppointments();
            List<AppointmentDTO> appointmentDTOs = appointments.stream()
                .map(appointment -> {
                    AppointmentDTO dto = new AppointmentDTO();
                    BeanUtils.copyProperties(appointment, dto);
                    return dto;
                })
                .collect(Collectors.toList());
            
            logger.info("返回预约列表, 数量: {}", appointmentDTOs.size());
            return ResponseEntity.ok(appointmentDTOs);
        } catch (Exception e) {
            logger.error("获取预约列表失败", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("获取预约列表失败: " + e.getMessage());
        }
    }

    @PutMapping("/appointments/{id}")
    public ResponseEntity<?> updateAppointment(
            @PathVariable Long id,
            @RequestBody AppointmentDTO appointmentDTO) {
        try {
            logger.info("更新预约请求, ID: {}, 数据: {}", id, appointmentDTO);
            
            // 添加聊天记录日志
            if (appointmentDTO.getChatHistory() != null) {
                logger.info("更新预约包含聊天记录，长度: {} 字符", appointmentDTO.getChatHistory().length());
            } else {
                logger.info("更新预约不包含聊天记录");
            }
            
            Appointment appointment = new Appointment();
            BeanUtils.copyProperties(appointmentDTO, appointment);
            
            Appointment updatedAppointment = appointmentService.updateAppointment(id, appointment);
            AppointmentDTO responseDTO = new AppointmentDTO();
            BeanUtils.copyProperties(updatedAppointment, responseDTO);
            
            logger.info("更新预约成功: {}", responseDTO);
            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            logger.error("更新预约失败, ID: " + id, e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("更新预约失败: " + e.getMessage());
        }
    }
} 