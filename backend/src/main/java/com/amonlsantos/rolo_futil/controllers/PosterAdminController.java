package com.amonlsantos.rolo_futil.controllers;

import com.amonlsantos.rolo_futil.services.AuthorizationService;
import com.amonlsantos.rolo_futil.services.PosterService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

import static com.amonlsantos.rolo_futil.domain.Permission.USER_ROLE_MANAGE;

/** Manutenção (admin): refaz os tamanhos dos pôsteres a partir das cópias mestre, sem acessar o TMDB. */
@RestController
@RequestMapping("/api/v1/admin/posters")
@RequiredArgsConstructor
public class PosterAdminController {

    private final PosterService posterService;
    private final AuthorizationService authorizationService;

    @PostMapping("/regenerate")
    public ResponseEntity<Map<String, Integer>> regenerate(@RequestAttribute UUID userId) {
        authorizationService.checkPermission(userId, USER_ROLE_MANAGE);
        return ResponseEntity.ok(Map.of("regenerated", posterService.regenerateAll()));
    }
}
