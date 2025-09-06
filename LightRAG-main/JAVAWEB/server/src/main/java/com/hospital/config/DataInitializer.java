package com.hospital.config;

import com.hospital.model.Medicine;
import com.hospital.repository.MedicineRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;

@Configuration
public class DataInitializer {

    @Bean
    public CommandLineRunner initData(@Autowired MedicineRepository medicineRepository) {
        return args -> {
            // 只有当药品表为空时初始化数据
            if (medicineRepository.count() == 0) {
                System.out.println("初始化药品数据...");
                
                Medicine medicine1 = new Medicine();
                medicine1.setName("阿莫西林胶囊");
                medicine1.setDescription("用于敏感菌所致的上呼吸道感染、下呼吸道感染、泌尿生殖道感染等");
                medicine1.setPrice(new BigDecimal("15.50"));
                medicine1.setUnit("盒");
                medicine1.setSpecification("500mg*24粒");
                medicine1.setManufacturer("哈药集团");
                
                Medicine medicine2 = new Medicine();
                medicine2.setName("布洛芬片");
                medicine2.setDescription("用于缓解轻至中度疼痛如头痛、关节痛、偏头痛、牙痛、肌肉痛、神经痛、痛经");
                medicine2.setPrice(new BigDecimal("8.80"));
                medicine2.setUnit("瓶");
                medicine2.setSpecification("0.2g*100片");
                medicine2.setManufacturer("白云山制药");
                
                Medicine medicine3 = new Medicine();
                medicine3.setName("盐酸氨溴索片");
                medicine3.setDescription("用于痰液粘稠、排痰困难的慢性支气管炎、急性支气管炎、支气管扩张等");
                medicine3.setPrice(new BigDecimal("12.30"));
                medicine3.setUnit("盒");
                medicine3.setSpecification("30mg*20片");
                medicine3.setManufacturer("江苏恒瑞医药");
                
                Medicine medicine4 = new Medicine();
                medicine4.setName("葡萄糖酸钙片");
                medicine4.setDescription("用于预防和治疗钙缺乏症，如骨质疏松、手足抽搐症、骨发育不全、佝偻病以及儿童、妊娠和哺乳期妇女、绝经期妇女钙的补充");
                medicine4.setPrice(new BigDecimal("9.50"));
                medicine4.setUnit("瓶");
                medicine4.setSpecification("0.5g*100片");
                medicine4.setManufacturer("北京同仁堂");
                
                Medicine medicine5 = new Medicine();
                medicine5.setName("维生素C片");
                medicine5.setDescription("用于预防和治疗各种急、慢性传染性疾病");
                medicine5.setPrice(new BigDecimal("5.60"));
                medicine5.setUnit("瓶");
                medicine5.setSpecification("100mg*100片");
                medicine5.setManufacturer("修正药业");
                
                medicineRepository.saveAll(Arrays.asList(medicine1, medicine2, medicine3, medicine4, medicine5));
                
                System.out.println("药品数据初始化完成！");
            }
        };
    }
}