package com.hospital.service;

import com.hospital.model.Prescription;
import java.util.List;

public interface PrescriptionService {
    List<Prescription> getAllPrescriptions();
    List<Prescription> getPrescriptionsByPatientId(Long patientId);
    Prescription getPrescriptionById(Long id);
    Prescription createPrescription(Prescription prescription);
} 