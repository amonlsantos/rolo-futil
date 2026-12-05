package com.amonlsantos.rolo_futil.domain.dtos;

import com.amonlsantos.rolo_futil.domain.UserRole;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class AssignRoleRequest {
    @NotNull(message = "Role is required")
    private UserRole role;
}
