package com.hospital.service.impl;

import com.hospital.model.Appointment;
import com.hospital.model.Medicine;
import com.hospital.model.Prescription;
import com.hospital.model.PrescriptionItem;
import com.hospital.repository.AppointmentRepository;
import com.hospital.repository.MedicineRepository;
import com.hospital.repository.PrescriptionRepository;
import com.hospital.service.PrescriptionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class PrescriptionServiceImpl implements PrescriptionService {

    @Autowired
    private PrescriptionRepository prescriptionRepository;
    
    @Autowired
    private MedicineRepository medicineRepository;
    
    @Autowired
    private AppointmentRepository appointmentRepository;

    @Override
    public List<Prescription> getAllPrescriptions() {
        return prescriptionRepository.findAll();
    }

    @Override
    public List<Prescription> getPrescriptionsByPatientId(Long patientId) {
        return prescriptionRepository.findByPatientId(patientId);
    }

    @Override
    public Prescription getPrescriptionById(Long id) {
        return prescriptionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("处方不存在，ID: " + id));
    }

    @Override
    @Transactional
    public Prescription createPrescription(Prescription prescription) {
        // 查询患者姓名
        if (prescription.getPatientId() != null) {
            Appointment appointment = appointmentRepository.findById(prescription.getPatientId())
                    .orElse(null);
            if (appointment != null) {
                prescription.setPatientName(appointment.getPatientName());
            }
        }
        
        // 处理处方药品信息
        if (prescription.getItems() != null && !prescription.getItems().isEmpty()) {
            prescription.setItems(
                prescription.getItems().stream().map(item -> {
                    // 查询药品信息并填充
                    if (item.getMedicineId() != null) {
                        Medicine medicine = medicineRepository.findById(item.getMedicineId())
                                .orElse(null);
                        if (medicine != null) {
                            item.setMedicineName(medicine.getName());
                            item.setMedicineSpecification(medicine.getSpecification());
                            item.setMedicineUnit(medicine.getUnit());
                        }
                    }
                    return item;
                }).collect(Collectors.toList())
            );
        }
        
        return prescriptionRepository.save(prescription);
    }
} 