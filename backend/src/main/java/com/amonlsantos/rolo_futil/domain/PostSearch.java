package com.amonlsantos.rolo_futil.domain;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Filtros da listagem pública. Listas vazias = sem filtro.
 * categoryIds: qualquer uma (OU). tagIds: o post precisa ter todas (E).
 * from/to: dia de publicação, ambos inclusivos.
 */
public record PostSearch(List<UUID> categoryIds, List<UUID> tagIds, LocalDate from, LocalDate to) {
    public PostSearch {
        categoryIds = categoryIds == null ? List.of() : List.copyOf(categoryIds);
        tagIds = tagIds == null ? List.of() : List.copyOf(tagIds);
    }
}
