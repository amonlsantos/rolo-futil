package com.amonlsantos.rolo_futil.controllers;

import com.amonlsantos.rolo_futil.domain.TmdbType;
import com.amonlsantos.rolo_futil.domain.dtos.TmdbDtos.SearchResult;
import com.amonlsantos.rolo_futil.domain.dtos.TmdbDtos.ShowSeasons;
import com.amonlsantos.rolo_futil.services.AuthorizationService;
import com.amonlsantos.rolo_futil.services.TmdbService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

import static com.amonlsantos.rolo_futil.domain.Permission.POST_CREATE;

/** Busca no TMDB para escolher pôsteres. Só quem escreve posts usa (e gasta a cota da chave). */
@RestController
@RequestMapping("/api/v1/tmdb")
@RequiredArgsConstructor
public class TmdbController {

    private final TmdbService tmdbService;
    private final AuthorizationService authorizationService;

    @GetMapping("/search")
    public ResponseEntity<List<SearchResult>> search(@RequestAttribute UUID userId,
                                                     @RequestParam String query,
                                                     @RequestParam(defaultValue = "movie") String type) {
        authorizationService.checkPermission(userId, POST_CREATE);
        TmdbType tmdbType = switch (type.toLowerCase()) {
            case "movie" -> TmdbType.MOVIE;
            case "tv" -> TmdbType.TV;
            default -> throw new IllegalArgumentException("type deve ser movie ou tv");
        };
        return ResponseEntity.ok(tmdbService.search(query, tmdbType));
    }

    @GetMapping("/tv/{tvId}/seasons")
    public ResponseEntity<ShowSeasons> seasons(@RequestAttribute UUID userId, @PathVariable int tvId) {
        authorizationService.checkPermission(userId, POST_CREATE);
        return ResponseEntity.ok(tmdbService.seasons(tvId));
    }
}
