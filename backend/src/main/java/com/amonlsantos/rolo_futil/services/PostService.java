package com.amonlsantos.rolo_futil.services;

import com.amonlsantos.rolo_futil.domain.PostSearch;
import org.springframework.data.domain.Page;
import com.amonlsantos.rolo_futil.domain.CreatePostRequest;
import com.amonlsantos.rolo_futil.domain.UpdatePostRequest;
import com.amonlsantos.rolo_futil.domain.entities.Post;
import com.amonlsantos.rolo_futil.domain.entities.User;

import java.util.List;
import java.util.UUID;

/**
 * Operações de post SEM checagem de permissão. Quem chama de fora (controllers de escrita)
 * deve passar pelo {@link PostEditorService}, que valida as permissões.
 */
public interface PostService {
    Post getPost(UUID id);

    /** Só publicados, filtrados e paginados; ordem pelo nº do rolo (mais recente primeiro, ou o contrário). */
    Page<Post> searchPublished(PostSearch search, int page, int size, boolean oldestFirst);

    /** Rascunhos do autor, mais recentes primeiro. */
    List<Post> getDraftPosts(User user);

    /** Rascunhos de todos os autores (fila de publicação). */
    List<Post> getAllDraftPosts();

    /** Sempre cria como DRAFT. */
    Post createPost(User user, CreatePostRequest createPostRequest);

    /** Atualiza conteúdo, categoria e tags. Nunca muda o status. */
    Post updatePost(UUID id, UpdatePostRequest updatePostRequest);

    /** Publica; na 1ª publicação atribui o número do rolo e a data de publicação. */
    Post publishPost(UUID id);

    /** Volta para DRAFT mantendo o número. */
    Post unpublishPost(UUID id);

    void deletePost(UUID id);
}
