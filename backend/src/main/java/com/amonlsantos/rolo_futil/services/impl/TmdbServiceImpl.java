package com.amonlsantos.rolo_futil.services.impl;

import com.amonlsantos.rolo_futil.domain.TmdbType;
import com.amonlsantos.rolo_futil.domain.dtos.TmdbDtos.Season;
import com.amonlsantos.rolo_futil.domain.dtos.TmdbDtos.SearchResult;
import com.amonlsantos.rolo_futil.domain.dtos.TmdbDtos.ShowSeasons;
import com.amonlsantos.rolo_futil.services.TmdbService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Objects;
import java.util.regex.Pattern;

@Slf4j
@Service
public class TmdbServiceImpl implements TmdbService {

    private static final String API_BASE = "https://api.themoviedb.org/3";
    /** Host fixo: o cliente só manda o caminho, nunca uma URL (evita o servidor buscar endereços arbitrários). */
    private static final String IMAGE_BASE = "https://image.tmdb.org/t/p/";
    private static final Pattern POSTER_PATH = Pattern.compile("^/[A-Za-z0-9_-]{1,64}\\.(jpg|jpeg|png)$");
    private static final int MAX_DOWNLOAD_BYTES = 15 * 1024 * 1024;
    private static final Duration TIMEOUT = Duration.ofSeconds(8);
    private static final int MAX_RESULTS = 12;

    private final String apiKey;
    private final HttpClient http;
    private final RestClient api;

    public TmdbServiceImpl(@Value("${app.tmdb.api-key:}") String apiKey, ObjectProvider<RestClient.Builder> restClientBuilder) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.http = HttpClient.newBuilder()
                .connectTimeout(TIMEOUT)
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(TIMEOUT);
        RestClient.Builder builder = restClientBuilder.getIfAvailable(RestClient::builder).baseUrl(API_BASE).requestFactory(factory);
        // Aceita a chave v3 (api_key) ou o token de leitura v4 (Bearer, começa com "eyJ")
        if (this.apiKey.startsWith("eyJ")) {
            builder.defaultHeader("Authorization", "Bearer " + this.apiKey);
        }
        this.api = builder.build();
    }

    @Override
    public List<SearchResult> search(String query, TmdbType type) {
        String q = query == null ? "" : query.trim();
        if (q.length() < 2) {
            throw new IllegalArgumentException("Digite pelo menos 2 letras para buscar.");
        }
        boolean movie = type == TmdbType.MOVIE;
        SearchResponse response = get(SearchResponse.class, "/search/" + (movie ? "movie" : "tv"),
                "query", q, "include_adult", "false");
        if (response == null || response.results() == null) return List.of();
        return response.results().stream()
                .limit(MAX_RESULTS)
                .map(r -> new SearchResult(r.id(), type,
                        movie ? r.title() : r.name(),
                        movie ? r.original_title() : r.original_name(),
                        year(movie ? r.release_date() : r.first_air_date()),
                        r.poster_path(), preview(r.poster_path())))
                .toList();
    }

    @Override
    public ShowSeasons seasons(int tvId) {
        ShowResponse show = get(ShowResponse.class, "/tv/" + tvId);
        if (show == null) {
            throw new TmdbException(HttpStatus.NOT_FOUND, "Série não encontrada no TMDB.");
        }
        List<Season> seasons = show.seasons() == null ? List.of() : show.seasons().stream()
                .filter(Objects::nonNull)
                .map(s -> new Season(s.season_number(), s.name(), year(s.air_date()), s.poster_path(), preview(s.poster_path())))
                .toList();
        return new ShowSeasons(show.id(), show.name(), show.poster_path(), preview(show.poster_path()), seasons);
    }

    @Override
    public byte[] downloadPoster(String posterPath) {
        if (posterPath == null || !POSTER_PATH.matcher(posterPath).matches()) {
            throw new IllegalArgumentException("Caminho de pôster do TMDB inválido.");
        }
        HttpRequest request = HttpRequest.newBuilder(URI.create(IMAGE_BASE + "original" + posterPath))
                .timeout(TIMEOUT).GET().build();
        try {
            HttpResponse<InputStream> response = http.send(request, HttpResponse.BodyHandlers.ofInputStream());
            try (InputStream body = response.body()) {
                if (response.statusCode() == 404) {
                    throw new TmdbException(HttpStatus.NOT_FOUND, "Pôster não encontrado no TMDB.");
                }
                if (response.statusCode() != 200) {
                    throw new TmdbException(HttpStatus.BAD_GATEWAY, "O TMDB não entregou o pôster (HTTP " + response.statusCode() + ").");
                }
                byte[] bytes = body.readNBytes(MAX_DOWNLOAD_BYTES + 1);
                if (bytes.length > MAX_DOWNLOAD_BYTES) {
                    throw new TmdbException(HttpStatus.BAD_GATEWAY, "Pôster do TMDB grande demais.");
                }
                return bytes;
            }
        } catch (IOException e) {
            throw new TmdbException(HttpStatus.BAD_GATEWAY, "Não foi possível baixar o pôster do TMDB.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new TmdbException(HttpStatus.BAD_GATEWAY, "Download do pôster interrompido.");
        }
    }

    /** GET na API com language=pt-BR e a chave; traduz erros para mensagens do blog. */
    private <T> T get(Class<T> type, String path, String... params) {
        if (apiKey.isEmpty()) {
            throw new TmdbException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Busca no TMDB desligada: configure TMDB_API_KEY no backend/.env. O upload de arquivo continua funcionando.");
        }
        try {
            return api.get().uri(uri -> {
                uri.path(path).queryParam("language", "pt-BR");
                for (int i = 0; i + 1 < params.length; i += 2) uri.queryParam(params[i], params[i + 1]);
                if (!apiKey.startsWith("eyJ")) uri.queryParam("api_key", apiKey);
                return uri.build();
            }).retrieve().body(type);
        } catch (HttpClientErrorException.NotFound e) {
            throw new TmdbException(HttpStatus.NOT_FOUND, "Não encontrado no TMDB.");
        } catch (HttpClientErrorException.Unauthorized e) {
            log.warn("TMDB rejected the API key");
            throw new TmdbException(HttpStatus.SERVICE_UNAVAILABLE, "O TMDB recusou a TMDB_API_KEY configurada.");
        } catch (RestClientException e) {
            log.warn("TMDB request failed: {}", e.getMessage());
            throw new TmdbException(HttpStatus.BAD_GATEWAY, "O TMDB não respondeu. Tente de novo ou envie o arquivo.");
        }
    }

    private static String preview(String posterPath) {
        return posterPath == null ? null : IMAGE_BASE + "w185" + posterPath;
    }

    private static Integer year(String date) {
        if (date == null || date.length() < 4) return null;
        try {
            return Integer.parseInt(date.substring(0, 4));
        } catch (NumberFormatException e) {
            return null;
        }
    }

    // Formato das respostas do TMDB (nomes iguais aos campos JSON)
    record SearchResponse(List<Result> results) {}

    record Result(int id, String title, String name, String original_title, String original_name,
                          String release_date, String first_air_date, String poster_path) {}

    record ShowResponse(int id, String name, String poster_path, List<SeasonResult> seasons) {}

    record SeasonResult(int season_number, String name, String air_date, String poster_path) {}
}
