package com.amonlsantos.rolo_futil.storage;

/**
 * Onde os arquivos de imagem ficam. Hoje: disco local ({@link LocalImageStorage}).
 * Para S3/R2, basta outra implementação desta interface; nada mais no código muda.
 * Chaves são caminhos relativos, ex.: {@code posters/3f2a...-780.jpg}.
 */
public interface ImageStorage {

    void save(String key, byte[] bytes);

    byte[] read(String key);

    boolean exists(String key);

    /** Apaga o arquivo; não falha se ele não existir. */
    void delete(String key);

    /** URL pela qual o navegador baixa o arquivo. */
    String publicUrl(String key);
}
