package com.amonlsantos.rolo_futil.domain.dtos;

import com.amonlsantos.rolo_futil.domain.UserRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class AdminUserDto {
    private UUID id;
    private String name;
    private String email;
    private LocalDateTime createdAt;
    private List<UserRole> roles;
}
