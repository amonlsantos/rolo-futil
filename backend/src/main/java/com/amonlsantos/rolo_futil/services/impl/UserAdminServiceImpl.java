package com.amonlsantos.rolo_futil.services.impl;

import com.amonlsantos.rolo_futil.domain.UserRole;
import com.amonlsantos.rolo_futil.domain.dtos.AdminUserDto;
import com.amonlsantos.rolo_futil.domain.entities.User;
import com.amonlsantos.rolo_futil.domain.entities.UserRoleAssignment;
import com.amonlsantos.rolo_futil.repositories.UserRepository;
import com.amonlsantos.rolo_futil.repositories.UserRoleAssignmentRepository;
import com.amonlsantos.rolo_futil.services.AuthorizationService;
import com.amonlsantos.rolo_futil.services.UserAdminService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import static com.amonlsantos.rolo_futil.domain.Permission.USER_ROLE_MANAGE;

@Service
@RequiredArgsConstructor
public class UserAdminServiceImpl implements UserAdminService {

    private final UserRepository userRepository;
    private final UserRoleAssignmentRepository userRoleAssignmentRepository;
    private final AuthorizationService authorizationService;

    @Override
    public List<AdminUserDto> listUsers(UUID adminUserId) {
        authorizationService.checkPermission(adminUserId, USER_ROLE_MANAGE);

        Map<UUID, List<UserRole>> rolesByUser = userRoleAssignmentRepository.findAll().stream()
                .collect(Collectors.groupingBy(
                        UserRoleAssignment::getUserId,
                        Collectors.mapping(UserRoleAssignment::getRole, Collectors.toList())
                ));

        return userRepository.findAll(Sort.by("createdAt")).stream()
                .map(user -> AdminUserDto.builder()
                        .id(user.getId())
                        .name(user.getName())
                        .email(user.getEmail())
                        .createdAt(user.getCreatedAt())
                        .roles(rolesByUser.getOrDefault(user.getId(), List.of()).stream().sorted().toList())
                        .build())
                .toList();
    }

    @Override
    @Transactional
    public UserRoleAssignment assignRole(UUID adminUserId, UUID targetUserId, UserRole role) {
        authorizationService.checkPermission(adminUserId, USER_ROLE_MANAGE);
        requireUser(targetUserId);

        boolean alreadyAssigned = userRoleAssignmentRepository
                .findByUserIdAndRole(targetUserId, role)
                .isPresent();

        if (alreadyAssigned) {
            throw new IllegalArgumentException(
                    "User " + targetUserId + " already has role: " + role
            );
        }

        UserRoleAssignment assignment = UserRoleAssignment.builder()
                .userId(targetUserId)
                .role(role)
                .build();

        return userRoleAssignmentRepository.save(assignment);
    }

    @Override
    @Transactional
    public void removeRole(UUID adminUserId, UUID targetUserId, UserRole role) {
        authorizationService.checkPermission(adminUserId, USER_ROLE_MANAGE);

        // Evita que o admin se tranque para fora tirando o próprio ADMIN
        if (adminUserId.equals(targetUserId) && role == UserRole.ADMIN) {
            throw new IllegalArgumentException("You cannot remove your own ADMIN role");
        }

        UserRoleAssignment assignment = userRoleAssignmentRepository
                .findByUserIdAndRole(targetUserId, role)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User " + targetUserId + " does not have role: " + role
                ));

        userRoleAssignmentRepository.delete(assignment);
    }

    @Override
    public List<UserRoleAssignment> getUserRoles(UUID adminUserId, UUID targetUserId) {
        authorizationService.checkPermission(adminUserId, USER_ROLE_MANAGE);
        requireUser(targetUserId);
        return userRoleAssignmentRepository.findByUserId(targetUserId);
    }

    private User requireUser(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + userId));
    }
}
