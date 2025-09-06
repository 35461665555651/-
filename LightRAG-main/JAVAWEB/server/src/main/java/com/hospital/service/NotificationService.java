package com.hospital.service;

import com.hospital.model.Appointment;

public interface NotificationService {
    void notifyAppointmentUpdate(Appointment appointment);
    void notifyQueueUpdate();
} 