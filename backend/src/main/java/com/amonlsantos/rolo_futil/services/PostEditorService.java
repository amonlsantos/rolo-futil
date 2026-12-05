package com.amonlsantos.rolo_futil.services;

import com.amonlsantos.rolo_futil.domain.CreatePostRequest;
import com.amonlsantos.rolo_futil.domain.UpdatePostRequest;
import com.amonlsantos.rolo_futil.domain.dtos.TmdbDtos.TmdbPosterRequest;
import com.amonlsantos.rolo_futil.domain.entities.Post;
import com.amonlsantos.rolo_futil.domain.entities.User;

import java.util.List;
import java.util.UUID;

/** Escrita de posts com checagem de permissão. Único caminho usado pelos controllers. */
public interface PostEditorService {

    Post writePost(User user, CreatePostRequest request);

    Post editPost(User user, UUID postId, UpdatePostRequest request);

    Post publishPost(User user, UUID postId);

    Post unpublishPost(User user, UUID postId);

    void deletePost(User user, UUID postId);

    /** Pôster enviado como arquivo (limpa a referência ao TMDB). */
    Post setUploadedPoster(User user, UUID postId, byte[] image);

    /** Pôster do TMDB: o arquivo é baixado e guardado pelo blog. */
    Post setTmdbPoster(User user, UUID postId, TmdbPosterRequest request);

    Post removePoster(User user, UUID postId);

    /** Rascunhos do próprio usuário. */
    List<Post> viewDrafts(User user);

    /** Rascunhos de todos (fila de publicação do editor). */
    List<Post> viewPendingDrafts(User user);
}
