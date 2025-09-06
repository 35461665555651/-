package com.hospital.model;

import lombok.Data;
import javax.persistence.*;

@Data
@Entity
@Table(name = "prescription_items")
public class PrescriptionItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    private Long medicineId;
    
    private Integer quantity;
    
    private String medicineName;
    
    private String medicineSpecification;
    
    private String medicineUnit;
    
    @ManyToOne
    @JoinColumn(name = "prescription_id")
    private Prescription prescription;
} 