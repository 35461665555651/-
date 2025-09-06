package com.hospital.service;

import com.hospital.model.Appointment;
import java.util.List;

public interface AppointmentService {
    Appointment createAppointment(Appointment appointment);
    List<Appointment> getPendingAppointments();
    Appointment updateAppointment(Long id, Appointment appointment);
} 