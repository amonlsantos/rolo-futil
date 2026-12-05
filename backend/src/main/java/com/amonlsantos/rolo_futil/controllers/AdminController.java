package com.amonlsantos.rolo_futil.controllers;

import com.amonlsantos.rolo_futil.domain.UserRole;
import com.amonlsantos.rolo_futil.domain.dtos.AdminUserDto;
import com.amonlsantos.rolo_futil.domain.dtos.AssignRoleRequest;
import com.amonlsantos.rolo_futil.domain.entities.UserRoleAssignment;
import com.amonlsantos.rolo_futil.services.UserAdminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** Gestão de usuários e roles. Toda rota exige a permissão USER_ROLE_MANAGE (role ADMIN). */
@RestController
@RequestMapping("/api/v1/admin/users")
@RequiredArgsConstructor
public class AdminController {

    private final UserAdminService userAdminService;

    @GetMapping
    public ResponseEntity<List<AdminUserDto>> listUsers(@RequestAttribute UUID userId) {
        return ResponseEntity.ok(userAdminService.listUsers(userId));
    }

    @GetMapping("/{targetUserId}/roles")
    public ResponseEntity<List<UserRoleAssignment>> getUserRoles(
            @RequestAttribute UUID userId,
            @PathVariable UUID targetUserId) {
        return ResponseEntity.ok(userAdminService.getUserRoles(userId, targetUserId));
    }

    @PostMapping("/{targetUserId}/roles")
    public ResponseEntity<UserRoleAssignment> assignRole(
            @RequestAttribute UUID userId,
            @PathVariable UUID targetUserId,
            @Valid @RequestBody AssignRoleRequest request) {
        UserRoleAssignment assignment = userAdminService.assignRole(userId, targetUserId, request.getRole());
        return new ResponseEntity<>(assignment, HttpStatus.CREATED);
    }

    @DeleteMapping("/{targetUserId}/roles/{role}")
    public ResponseEntity<Void> removeRole(
            @RequestAttribute UUID userId,
            @PathVariable UUID targetUserId,
            @PathVariable UserRole role) {
        userAdminService.removeRole(userId, targetUserId, role);
        return ResponseEntity.noContent().build();
    }
}
