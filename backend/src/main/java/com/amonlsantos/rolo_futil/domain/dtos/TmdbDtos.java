package com.amonlsantos.rolo_futil.domain.dtos;

import com.amonlsantos.rolo_futil.domain.TmdbType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

/** Respostas e pedidos da integração com o TMDB. */
public final class TmdbDtos {

    private TmdbDtos() {}

    /** Resultado de busca. posterPath é o caminho do TMDB (ex.: /abc.jpg); previewUrl é só para pré-visualizar. */
    public record SearchResult(int tmdbId, TmdbType type, String title, String originalTitle,
                               Integer year, String posterPath, String previewUrl) {}

    public record Season(int seasonNumber, String name, Integer year, String posterPath, String previewUrl) {}

    public record ShowSeasons(int tmdbId, String name, String posterPath, String previewUrl, java.util.List<Season> seasons) {}

    /** Pedido para usar um pôster do TMDB num post (o arquivo é baixado e salvo pelo blog). */
    public record TmdbPosterRequest(@NotBlank String posterPath, @NotNull TmdbType tmdbType,
                                    @NotNull @Positive Integer tmdbId, @PositiveOrZero Integer seasonNumber) {}
}
