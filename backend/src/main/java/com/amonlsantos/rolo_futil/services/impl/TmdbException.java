package com.amonlsantos.rolo_futil.services.impl;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/** Falha ao falar com o TMDB (sem chave, fora do ar, não encontrado). */
@Getter
public class TmdbException extends RuntimeException {
    private final HttpStatus status;

    public TmdbException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }
}
