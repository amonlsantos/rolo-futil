package com.amonlsantos.rolo_futil.controllers;

import com.amonlsantos.rolo_futil.domain.CreatePostRequest;
import com.amonlsantos.rolo_futil.domain.PostStatus;
import com.amonlsantos.rolo_futil.domain.UpdatePostRequest;
import com.amonlsantos.rolo_futil.domain.dtos.CreatePostRequestDto;
import com.amonlsantos.rolo_futil.domain.dtos.PostDto;
import com.amonlsantos.rolo_futil.domain.dtos.TmdbDtos.TmdbPosterRequest;
import com.amonlsantos.rolo_futil.domain.dtos.UpdatePostRequestDto;
import com.amonlsantos.rolo_futil.domain.entities.Post;
import com.amonlsantos.rolo_futil.domain.entities.User;
import com.amonlsantos.rolo_futil.mappers.PostMapper;
import com.amonlsantos.rolo_futil.services.AuthorizationService;
import com.amonlsantos.rolo_futil.services.PostEditorService;
import com.amonlsantos.rolo_futil.services.PostService;
import com.amonlsantos.rolo_futil.services.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

import java.util.List;
import java.util.UUID;

import static com.amonlsantos.rolo_futil.domain.Permission.POST_EDIT_ANY;
import static com.amonlsantos.rolo_futil.domain.Permission.POST_PUBLISH;

/**
 * Escrita e fluxo de publicação. Toda rota exige login e as permissões são checadas
 * no {@link PostEditorService}. O status nunca vem do cliente: criar gera rascunho,
 * e só publish/unpublish mudam o status.
 */
@RestController
@RequestMapping(path = "/api/v1/posts/editor")
@RequiredArgsConstructor
public class PostEditorController {

    private final PostEditorService postEditorService;
    private final PostService postService;
    private final AuthorizationService authorizationService;
    private final UserService userService;
    private final PostMapper postMapper;

    @PostMapping("/write")
    public ResponseEntity<PostDto> write(@RequestAttribute UUID userId,
                                         @Valid @RequestBody CreatePostRequestDto dto) {
        CreatePostRequest request = postMapper.toCreatePostRequest(dto);
        Post post = postEditorService.writePost(user(userId), request);
        return new ResponseEntity<>(postMapper.toDto(post), HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<PostDto> edit(@RequestAttribute UUID userId,
                                        @PathVariable UUID id,
                                        @Valid @RequestBody UpdatePostRequestDto dto) {
        UpdatePostRequest request = postMapper.toUpdatePostRequest(dto);
        return ResponseEntity.ok(postMapper.toDto(postEditorService.editPost(user(userId), id, request)));
    }

    @PatchMapping("/{id}/publish")
    public ResponseEntity<PostDto> publish(@RequestAttribute UUID userId, @PathVariable UUID id) {
        return ResponseEntity.ok(postMapper.toDto(postEditorService.publishPost(user(userId), id)));
    }

    @PatchMapping("/{id}/unpublish")
    public ResponseEntity<PostDto> unpublish(@RequestAttribute UUID userId, @PathVariable UUID id) {
        return ResponseEntity.ok(postMapper.toDto(postEditorService.unpublishPost(user(userId), id)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@RequestAttribute UUID userId, @PathVariable UUID id) {
        postEditorService.deletePost(user(userId), id);
        return ResponseEntity.noContent().build();
    }

    /** Pôster por upload (JPEG, PNG ou WebP, até 5 MB). */
    @PutMapping(path = "/{id}/poster", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<PostDto> uploadPoster(@RequestAttribute UUID userId, @PathVariable UUID id,
                                                @RequestPart("file") MultipartFile file) throws IOException {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("Envie um arquivo de imagem.");
        }
        return ResponseEntity.ok(postMapper.toDto(postEditorService.setUploadedPoster(user(userId), id, file.getBytes())));
    }

    /** Pôster escolhido no TMDB: o backend baixa e guarda o arquivo. */
    @PutMapping("/{id}/poster/tmdb")
    public ResponseEntity<PostDto> tmdbPoster(@RequestAttribute UUID userId, @PathVariable UUID id,
                                              @Valid @RequestBody TmdbPosterRequest request) {
        return ResponseEntity.ok(postMapper.toDto(postEditorService.setTmdbPoster(user(userId), id, request)));
    }

    @DeleteMapping("/{id}/poster")
    public ResponseEntity<PostDto> removePoster(@RequestAttribute UUID userId, @PathVariable UUID id) {
        return ResponseEntity.ok(postMapper.toDto(postEditorService.removePoster(user(userId), id)));
    }

    /** Meus rascunhos. */
    @GetMapping("/drafts")
    public ResponseEntity<List<PostDto>> drafts(@RequestAttribute UUID userId) {
        return ResponseEntity.ok(toDtos(postEditorService.viewDrafts(user(userId))));
    }

    /** Rascunhos de todos, aguardando publicação (editor). */
    @GetMapping("/pending")
    public ResponseEntity<List<PostDto>> pending(@RequestAttribute UUID userId) {
        return ResponseEntity.ok(toDtos(postEditorService.viewPendingDrafts(user(userId))));
    }

    /** Ver um post em qualquer status: o autor vê os seus; editor/admin veem todos. */
    @GetMapping("/{id}")
    public ResponseEntity<PostDto> get(@RequestAttribute UUID userId, @PathVariable UUID id) {
        Post post = postService.getPost(id);
        boolean isOwner = post.getAuthor().getId().equals(userId);
        if (!isOwner && post.getStatus() != PostStatus.PUBLISHED
                && !authorizationService.hasPermission(userId, POST_EDIT_ANY)
                && !authorizationService.hasPermission(userId, POST_PUBLISH)) {
            throw new SecurityException("You cannot view this draft");
        }
        return ResponseEntity.ok(postMapper.toDto(post));
    }

    private User user(UUID userId) {
        return userService.getUserById(userId);
    }

    private List<PostDto> toDtos(List<Post> posts) {
        return posts.stream().map(postMapper::toDto).toList();
    }
}
