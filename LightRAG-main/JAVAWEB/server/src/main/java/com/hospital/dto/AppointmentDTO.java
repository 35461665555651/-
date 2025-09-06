package com.hospital.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class AppointmentDTO {
    private Long id;
    private String patientName;
    private String symptoms;
    private LocalDateTime registrationTime;
    private LocalDateTime appointmentDate;
    private Long departmentId;
    private String departmentName;
    private Long doctorId;
    private String doctorName;
    private String status;
    private String diagnosis;
    private String notes;
    private String chatHistory;
} 