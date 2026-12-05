package com.amonlsantos.rolo_futil.mappers;

import com.amonlsantos.rolo_futil.services.PosterService;
import lombok.RequiredArgsConstructor;
import org.mapstruct.Named;
import org.springframework.stereotype.Component;

/** Converte a chave do pôster em URLs, para o PostMapper. */
@Component
@RequiredArgsConstructor
public class PosterUrls {

    private final PosterService posterService;

    @Named("posterUrl")
    public String posterUrl(String posterKey) {
        return posterService.url(posterKey, false);
    }

    @Named("posterThumbUrl")
    public String posterThumbUrl(String posterKey) {
        return posterService.url(posterKey, true);
    }
}
