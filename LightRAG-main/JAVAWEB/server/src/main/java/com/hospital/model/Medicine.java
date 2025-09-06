package com.hospital.model;

import lombok.Data;
import javax.persistence.*;
import java.math.BigDecimal;

@Data
@Entity
@Table(name = "medicines")
public class Medicine {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    private String name;
    
    @Column(length = 500)
    private String description;
    
    private BigDecimal price;
    
    private String unit; // 单位：片、瓶、盒等
    
    private String specification; // 规格：如500mg等
    
    private String manufacturer; // 生产厂家
} 