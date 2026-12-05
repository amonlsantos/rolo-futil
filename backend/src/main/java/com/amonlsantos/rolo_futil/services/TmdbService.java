package com.amonlsantos.rolo_futil.services;

import com.amonlsantos.rolo_futil.domain.TmdbType;
import com.amonlsantos.rolo_futil.domain.dtos.TmdbDtos.SearchResult;
import com.amonlsantos.rolo_futil.domain.dtos.TmdbDtos.ShowSeasons;

import java.util.List;

/**
 * Único ponto de contato com o TMDB. Usado só na hora de escolher o pôster: o arquivo é baixado
 * e guardado pelo blog, então se a API do TMDB mudar, só este serviço precisa ser ajustado e
 * os posts existentes não são afetados.
 */
public interface TmdbService {

    List<SearchResult> search(String query, TmdbType type);

    ShowSeasons seasons(int tvId);

    /** Baixa o arquivo original do pôster. Só aceita caminhos no formato do TMDB (ex.: /abc123.jpg). */
    byte[] downloadPoster(String posterPath);
}
