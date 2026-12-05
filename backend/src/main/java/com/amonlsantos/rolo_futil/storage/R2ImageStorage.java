package com.amonlsantos.rolo_futil.storage;

import jakarta.annotation.PreDestroy;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.S3Exception;

import java.net.URI;
import java.time.Duration;

/**
 * Imagens no Cloudflare R2 (API compatível com S3). Usado em produção (app.storage.type=r2),
 * onde o disco do servidor é temporário. O navegador não fala com o R2: as URLs continuam /media/{key}
 * e o Worker da Cloudflare entrega o arquivo direto do bucket.
 */
@Component
@ConditionalOnProperty(name = "app.storage.type", havingValue = "r2")
public class R2ImageStorage implements ImageStorage {

    /** Cada versão de pôster tem nome único (UUID), então o cache pode ser eterno. */
    private static final String CACHE_CONTROL = "public, max-age=31536000, immutable";

    private final S3Client s3;
    private final String bucket;

    public R2ImageStorage(
            @Value("${app.storage.r2.endpoint}") String endpoint,
            @Value("${app.storage.r2.bucket}") String bucket,
            @Value("${app.storage.r2.access-key-id}") String accessKeyId,
            @Value("${app.storage.r2.secret-access-key}") String secretAccessKey) {
        this.bucket = bucket;
        this.s3 = S3Client.builder()
                .endpointOverride(URI.create(endpoint))
                // R2 ignora a região, mas o SDK exige uma; "auto" é o valor documentado pela Cloudflare
                .region(Region.of("auto"))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(accessKeyId, secretAccessKey)))
                .forcePathStyle(true)
                .httpClientBuilder(UrlConnectionHttpClient.builder()
                        .connectionTimeout(Duration.ofSeconds(5))
                        .socketTimeout(Duration.ofSeconds(30)))
                .build();
    }

    @Override
    public void save(String key, byte[] bytes) {
        s3.putObject(b -> b.bucket(bucket).key(ImageKeys.check(key))
                        .contentType(contentType(key))
                        .cacheControl(CACHE_CONTROL),
                RequestBody.fromBytes(bytes));
    }

    @Override
    public byte[] read(String key) {
        return s3.getObjectAsBytes(b -> b.bucket(bucket).key(ImageKeys.check(key))).asByteArray();
    }

    @Override
    public boolean exists(String key) {
        try {
            s3.headObject(b -> b.bucket(bucket).key(ImageKeys.check(key)));
            return true;
        } catch (NoSuchKeyException e) {
            return false;
        } catch (S3Exception e) {
            if (e.statusCode() == 404) return false;
            throw e;
        }
    }

    /** Apagar uma chave que não existe não é erro no S3/R2. */
    @Override
    public void delete(String key) {
        s3.deleteObject(b -> b.bucket(bucket).key(ImageKeys.check(key)));
    }

    @Override
    public String publicUrl(String key) {
        return ImageKeys.URL_PREFIX + key;
    }

    @PreDestroy
    void close() {
        s3.close();
    }

    private static String contentType(String key) {
        if (key.endsWith(".png")) return "image/png";
        if (key.endsWith(".webp")) return "image/webp";
        return "image/jpeg";
    }
}
