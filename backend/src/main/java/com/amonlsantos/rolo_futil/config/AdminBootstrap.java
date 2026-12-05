package com.amonlsantos.rolo_futil.config;

import com.amonlsantos.rolo_futil.domain.UserRole;
import com.amonlsantos.rolo_futil.domain.entities.User;
import com.amonlsantos.rolo_futil.domain.entities.UserRoleAssignment;
import com.amonlsantos.rolo_futil.repositories.UserRepository;
import com.amonlsantos.rolo_futil.repositories.UserRoleAssignmentRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/**
 * Promove a ADMIN a conta de {@code app.admin-email} (env ADMIN_EMAIL) na subida da aplicação.
 *
 * Não existe rota para isso: o único jeito de criar um admin é ter acesso ao servidor.
 * Uso: cadastre-se normalmente, defina ADMIN_EMAIL (.env na raiz ou, em produção, no Cloud Run), reinicie uma vez e
 * depois remova a variável (a role fica salva no banco).
 * A conta precisa já existir; o cadastro nunca promove ninguém.
 */
@Component
@Slf4j
public class AdminBootstrap implements ApplicationRunner {

    private final UserRepository userRepository;
    private final UserRoleAssignmentRepository userRoleAssignmentRepository;
    private final String adminEmail;

    public AdminBootstrap(UserRepository userRepository,
                          UserRoleAssignmentRepository userRoleAssignmentRepository,
                          @Value("${app.admin-email:}") String adminEmail) {
        this.userRepository = userRepository;
        this.userRoleAssignmentRepository = userRoleAssignmentRepository;
        this.adminEmail = adminEmail == null ? "" : adminEmail.trim();
    }

    @Override
    public void run(ApplicationArguments args) {
        if (adminEmail.isEmpty()) {
            return;
        }
        userRepository.findByEmail(adminEmail).ifPresentOrElse(
                this::grantAdmin,
                () -> log.warn("ADMIN_EMAIL is set but no account exists for it. Register first, then restart.")
        );
        log.warn("ADMIN_EMAIL is set: remove it once your admin account is created.");
    }

    private void grantAdmin(User user) {
        if (userRoleAssignmentRepository.findByUserIdAndRole(user.getId(), UserRole.ADMIN).isPresent()) {
            log.info("{} is already ADMIN", user.getEmail());
            return;
        }
        userRoleAssignmentRepository.save(UserRoleAssignment.builder()
                .userId(user.getId())
                .role(UserRole.ADMIN)
                .build());
        log.info("Granted ADMIN to {}", user.getEmail());
    }
}
