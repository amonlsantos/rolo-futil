package com.amonlsantos.rolo_futil.services.impl;

import com.amonlsantos.rolo_futil.repositories.PostRepository;
import com.amonlsantos.rolo_futil.services.PosterService;
import com.amonlsantos.rolo_futil.storage.ImageStorage;
import lombok.extern.slf4j.Slf4j;
import net.coobird.thumbnailator.Thumbnails;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Iterator;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
public class PosterServiceImpl implements PosterService {

    private static final int MASTER_WIDTH = 1500;
    private static final int PAGE_WIDTH = 780;
    private static final int CARD_WIDTH = 300;
    private static final double JPEG_QUALITY = 0.82;
    /** Lido do cabeçalho antes de decodificar: barra "bombas" (arquivo pequeno, imagem gigante). */
    private static final long MAX_PIXELS = 40_000_000L;
    private static final int MIN_WIDTH = 200;
    private static final Set<String> ALLOWED_FORMATS = Set.of("jpeg", "png", "webp");

    private final ImageStorage storage;
    private final PostRepository postRepository;

    public PosterServiceImpl(ImageStorage storage, PostRepository postRepository) {
        this.storage = storage;
        this.postRepository = postRepository;
        ImageIO.scanForPlugins(); // registra o leitor de WebP
    }

    @Override
    public String store(byte[] image) {
        checkHeader(image);
        BufferedImage source = decode(image);
        if (source.getWidth() < MIN_WIDTH) {
            throw new IllegalArgumentException("A imagem é pequena demais (mínimo " + MIN_WIDTH + "px de largura).");
        }

        String key = UUID.randomUUID().toString();
        byte[] master = resize(source, MASTER_WIDTH);
        storage.save(fileKey(key, "master"), master);
        writeSizes(key, master);
        deleteOnRollback(key);
        return key;
    }

    @Override
    public void deleteAfterCommit(String posterKey) {
        if (posterKey == null) return;
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    deleteFiles(posterKey);
                }
            });
        } else {
            deleteFiles(posterKey);
        }
    }

    @Override
    public String url(String posterKey, boolean thumbnail) {
        if (posterKey == null) return null;
        return storage.publicUrl(fileKey(posterKey, String.valueOf(thumbnail ? CARD_WIDTH : PAGE_WIDTH)));
    }

    @Override
    public int regenerateAll() {
        int count = 0;
        for (String key : postRepository.findAllPosterKeys()) {
            String masterKey = fileKey(key, "master");
            if (!storage.exists(masterKey)) {
                log.warn("Poster master missing: {}", masterKey);
                continue;
            }
            writeSizes(key, storage.read(masterKey));
            count++;
        }
        return count;
    }

    private void writeSizes(String key, byte[] master) {
        BufferedImage source = decode(master);
        storage.save(fileKey(key, String.valueOf(PAGE_WIDTH)), resize(source, PAGE_WIDTH));
        storage.save(fileKey(key, String.valueOf(CARD_WIDTH)), resize(source, CARD_WIDTH));
    }

    /** Se a transação que usaria o pôster novo falhar, não deixa arquivos órfãos. */
    private void deleteOnRollback(String key) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) return;
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) deleteFiles(key);
            }
        });
    }

    private void deleteFiles(String key) {
        for (String size : new String[]{"master", String.valueOf(PAGE_WIDTH), String.valueOf(CARD_WIDTH)}) {
            try {
                storage.delete(fileKey(key, size));
            } catch (RuntimeException e) {
                log.warn("Could not delete poster file {}", fileKey(key, size), e);
            }
        }
    }

    private static String fileKey(String key, String size) {
        return "posters/" + key + "-" + size + ".jpg";
    }

    /** Confere formato e dimensões só pelo cabeçalho, sem decodificar a imagem. */
    private void checkHeader(byte[] image) {
        try (ImageInputStream in = ImageIO.createImageInputStream(new ByteArrayInputStream(image))) {
            Iterator<ImageReader> readers = in == null ? null : ImageIO.getImageReaders(in);
            if (readers == null || !readers.hasNext()) {
                throw new IllegalArgumentException("Arquivo não é uma imagem válida (use JPEG, PNG ou WebP).");
            }
            ImageReader reader = readers.next();
            try {
                String format = reader.getFormatName().toLowerCase();
                if (!ALLOWED_FORMATS.contains(format)) {
                    throw new IllegalArgumentException("Formato não aceito: use JPEG, PNG ou WebP.");
                }
                reader.setInput(in, true, true);
                long pixels = (long) reader.getWidth(0) * reader.getHeight(0);
                if (pixels > MAX_PIXELS) {
                    throw new IllegalArgumentException("Imagem grande demais (máximo 40 megapixels).");
                }
            } finally {
                reader.dispose();
            }
        } catch (IOException e) {
            throw new IllegalArgumentException("Arquivo não é uma imagem válida (use JPEG, PNG ou WebP).");
        }
    }

    /** Decodifica respeitando a orientação EXIF (fotos de celular) e achata transparência sobre branco. */
    private BufferedImage decode(byte[] image) {
        try {
            BufferedImage img = Thumbnails.of(new ByteArrayInputStream(image)).scale(1.0).asBufferedImage();
            if (img.getType() == BufferedImage.TYPE_INT_RGB) return img;
            BufferedImage rgb = new BufferedImage(img.getWidth(), img.getHeight(), BufferedImage.TYPE_INT_RGB);
            Graphics2D g = rgb.createGraphics();
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, img.getWidth(), img.getHeight());
            g.drawImage(img, 0, 0, null);
            g.dispose();
            return rgb;
        } catch (IOException | RuntimeException e) {
            throw new IllegalArgumentException("Não foi possível ler a imagem.");
        }
    }

    /** JPEG com no máximo `width` de largura (nunca amplia), proporção mantida. */
    private byte[] resize(BufferedImage source, int width) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Thumbnails.of(source)
                    .width(Math.min(width, source.getWidth()))
                    .outputFormat("jpg")
                    .outputQuality(JPEG_QUALITY)
                    .toOutputStream(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
