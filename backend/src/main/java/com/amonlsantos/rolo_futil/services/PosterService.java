package com.amonlsantos.rolo_futil.services;

/**
 * Pôsteres: valida a imagem e guarda 3 versões (mestre ≤1500px, 780px e 300px de largura, JPEG).
 * O mestre fica guardado para gerar tamanhos novos no futuro sem depender da origem (TMDB/upload).
 */
public interface PosterService {

    /** Valida e grava as versões; devolve a chave nova (usada em {@link #url}). */
    String store(byte[] image);

    /** Apaga as versões quando a transação atual terminar com sucesso (ou já, sem transação). */
    void deleteAfterCommit(String posterKey);

    /** URL da versão para página (780px) ou card (300px); null sem pôster. */
    String url(String posterKey, boolean thumbnail);

    /** Refaz 780px e 300px de todos os pôsteres a partir dos mestres (sem rede). Devolve quantos. */
    int regenerateAll();
}
