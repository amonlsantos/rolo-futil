package com.amonlsantos.rolo_futil.storage;

import java.util.regex.Pattern;

/** Regras comuns às implementações de {@link ImageStorage}. */
final class ImageKeys {

    /** Prefixo das URLs públicas: localmente servido pelo WebConfig, em produção pelo Worker da Cloudflare. */
    static final String URL_PREFIX = "/media/";

    /** Só chaves geradas pelo sistema: minúsculas, números, hífen e barras, ex.: posters/3f2a...-780.jpg */
    private static final Pattern SAFE_KEY = Pattern.compile("^[a-z0-9-]+(/[a-z0-9-]+)*\\.[a-z]+$");

    private ImageKeys() {}

    static String check(String key) {
        if (key == null || !SAFE_KEY.matcher(key).matches()) {
            throw new IllegalArgumentException("Invalid image key");
        }
        return key;
    }
}
