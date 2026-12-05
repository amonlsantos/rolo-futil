package com.amonlsantos.rolo_futil.controllers;

import com.amonlsantos.rolo_futil.domain.PostStatus;
import com.amonlsantos.rolo_futil.domain.dtos.PostDto;
import com.amonlsantos.rolo_futil.domain.PostSearch;
import com.amonlsantos.rolo_futil.domain.dtos.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import java.time.LocalDate;
import com.amonlsantos.rolo_futil.domain.entities.Post;
import com.amonlsantos.rolo_futil.mappers.PostMapper;
import com.amonlsantos.rolo_futil.services.PostService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** Leitura pública: só posts publicados. Escrita fica em {@link PostEditorController}. */
@RestController
@RequestMapping(path = "/api/v1/posts")
@RequiredArgsConstructor
public class PostController {

    private final PostService postService;
    private final PostMapper postMapper;

    /**
     * Acervo público, paginado. Ex.: ?page=0&size=12&categoryIds=a,b&tagIds=x,y&from=2026-01-01&to=2026-06-30&sort=oldest
     * Categorias: qualquer uma. Tags: todas. Datas: dia de publicação, inclusivas.
     */
    @GetMapping
    public ResponseEntity<PageResponse<PostDto>> searchPosts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(required = false) List<UUID> categoryIds,
            @RequestParam(required = false) List<UUID> tagIds,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "newest") String sort) {
        boolean oldestFirst = switch (sort) {
            case "newest" -> false;
            case "oldest" -> true;
            default -> throw new IllegalArgumentException("sort deve ser newest ou oldest");
        };
        Page<Post> posts = postService.searchPublished(new PostSearch(categoryIds, tagIds, from, to), page, size, oldestFirst);
        return ResponseEntity.ok(PageResponse.of(posts, postMapper::toDto));
    }

    @GetMapping(path = "/{id}")
    public ResponseEntity<PostDto> getPost(@PathVariable UUID id) {
        Post post = postService.getPost(id);
        if (post.getStatus() != PostStatus.PUBLISHED) {
            // Rascunho não existe para o público (mesma resposta de "não encontrado")
            throw new EntityNotFoundException("Post does not exist with ID " + id);
        }
        return ResponseEntity.ok(postMapper.toDto(post));
    }
}
