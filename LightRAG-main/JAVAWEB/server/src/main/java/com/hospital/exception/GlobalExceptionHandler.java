package com.hospital.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;

import javax.persistence.EntityNotFoundException;
import java.time.format.DateTimeParseException;

@ControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger logger = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(Exception.class)
    public ResponseEntity<String> handleException(Exception e) {
        logger.error("未处理的异常", e);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body("服务器内部错误: " + e.getMessage());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<String> handleHttpMessageNotReadableException(HttpMessageNotReadableException e) {
        logger.error("请求数据格式错误", e);
        
        // 检查是否是日期格式错误
        if (e.getCause() instanceof DateTimeParseException) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("日期格式错误: 请使用ISO格式的日期时间 (yyyy-MM-ddTHH:mm:ss)");
        }
        
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body("请求数据格式错误: " + e.getMessage());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<String> handleIllegalArgumentException(IllegalArgumentException e) {
        logger.error("参数错误", e);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body("参数错误: " + e.getMessage());
    }

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<String> handleEntityNotFoundException(EntityNotFoundException e) {
        logger.error("实体不存在", e);
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body("资源不存在: " + e.getMessage());
    }

    @ExceptionHandler(DateTimeParseException.class)
    public ResponseEntity<String> handleDateTimeParseException(DateTimeParseException e) {
        logger.error("日期格式错误", e);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body("日期格式错误: 请使用ISO格式的日期时间 (yyyy-MM-ddTHH:mm:ss)");
    }
} 