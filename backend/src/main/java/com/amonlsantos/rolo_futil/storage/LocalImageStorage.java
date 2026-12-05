package com.amonlsantos.rolo_futil.storage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;

/** Imagens em uma pasta do disco (app.storage.local-path), servidas em /media/** (ver WebConfig). Padrão no dev. */
@Component
@ConditionalOnProperty(name = "app.storage.type", havingValue = "local", matchIfMissing = true)
public class LocalImageStorage implements ImageStorage {

    public static final String URL_PREFIX = ImageKeys.URL_PREFIX;

    private final Path root;

    public LocalImageStorage(@Value("${app.storage.local-path}") String localPath) {
        this.root = Path.of(localPath).toAbsolutePath().normalize();
    }

    public Path getRoot() {
        return root;
    }

    @Override
    public void save(String key, byte[] bytes) {
        Path target = resolve(key);
        try {
            Files.createDirectories(target.getParent());
            // grava num temporário e move: quem lê nunca vê arquivo pela metade
            Path tmp = Files.createTempFile(target.getParent(), ".upload-", ".tmp");
            Files.write(tmp, bytes);
            Files.move(tmp, target, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
        } catch (IOException e) {
            throw new UncheckedIOException("Could not save image " + key, e);
        }
    }

    @Override
    public byte[] read(String key) {
        try {
            return Files.readAllBytes(resolve(key));
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read image " + key, e);
        }
    }

    @Override
    public boolean exists(String key) {
        return Files.exists(resolve(key));
    }

    @Override
    public void delete(String key) {
        try {
            Files.deleteIfExists(resolve(key));
        } catch (IOException e) {
            throw new UncheckedIOException("Could not delete image " + key, e);
        }
    }

    @Override
    public String publicUrl(String key) {
        return URL_PREFIX + key;
    }

    /** Só aceita chaves geradas pelo sistema; nunca sai da pasta raiz. */
    private Path resolve(String key) {
        Path path = root.resolve(ImageKeys.check(key)).normalize();
        if (!path.startsWith(root)) {
            throw new IllegalArgumentException("Invalid image key");
        }
        return path;
    }
}
