package com.hospital.model;

import lombok.Data;
import javax.persistence.*;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "appointments")
public class Appointment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    private String patientName;
    
    @Column(length = 1000)
    private String symptoms;
    
    private LocalDateTime registrationTime;
    private LocalDateTime appointmentDate;
    private Long departmentId;
    private Long doctorId;
    private String status;
    
    @Column(length = 1000)
    private String diagnosis;
    
    @Column(length = 500)
    private String notes;
    
    // 添加部门名称和医生名称，用于显示
    @Column(length = 100)
    private String departmentName;
    
    @Column(length = 100)
    private String doctorName;
    
    // 添加聊天记录字段，使用LONGTEXT类型存储JSON格式的聊天历史
    @Column(columnDefinition = "LONGTEXT")
    private String chatHistory;
} 