package com.amonlsantos.rolo_futil.services.impl;

import com.amonlsantos.rolo_futil.domain.CreatePostRequest;
import com.amonlsantos.rolo_futil.domain.TmdbType;
import com.amonlsantos.rolo_futil.domain.UpdatePostRequest;
import com.amonlsantos.rolo_futil.domain.dtos.TmdbDtos.TmdbPosterRequest;
import com.amonlsantos.rolo_futil.domain.entities.Post;
import com.amonlsantos.rolo_futil.domain.entities.User;
import com.amonlsantos.rolo_futil.services.AuthorizationService;
import com.amonlsantos.rolo_futil.services.PostEditorService;
import com.amonlsantos.rolo_futil.services.PostService;
import com.amonlsantos.rolo_futil.services.PosterService;
import com.amonlsantos.rolo_futil.services.TmdbService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

import static com.amonlsantos.rolo_futil.domain.Permission.*;

@Service
@RequiredArgsConstructor
public class PostEditorServiceImpl implements PostEditorService {

    private final PostService postService;
    private final AuthorizationService authorizationService;
    private final PosterService posterService;
    private final TmdbService tmdbService;

    @Override
    @Transactional
    public Post writePost(User user, CreatePostRequest request) {
        authorizationService.checkPermission(user.getId(), POST_CREATE);
        return postService.createPost(user, request);
    }

    @Override
    @Transactional
    public Post editPost(User user, UUID postId, UpdatePostRequest request) {
        checkCanEdit(postService.getPost(postId), user);
        return postService.updatePost(postId, request);
    }

    @Override
    @Transactional
    public Post publishPost(User user, UUID postId) {
        authorizationService.checkPermission(user.getId(), POST_PUBLISH);
        return postService.publishPost(postId);
    }

    @Override
    @Transactional
    public Post unpublishPost(User user, UUID postId) {
        authorizationService.checkPermission(user.getId(), POST_PUBLISH);
        return postService.unpublishPost(postId);
    }

    @Override
    @Transactional
    public void deletePost(User user, UUID postId) {
        authorizationService.checkPermission(user.getId(), POST_DELETE);
        String posterKey = postService.getPost(postId).getPosterKey();
        postService.deletePost(postId);
        posterService.deleteAfterCommit(posterKey);
    }

    @Override
    public List<Post> viewDrafts(User user) {
        authorizationService.checkPermission(user.getId(), POST_VIEW_DRAFTS);
        return postService.getDraftPosts(user);
    }

    @Override
    public List<Post> viewPendingDrafts(User user) {
        authorizationService.checkPermission(user.getId(), POST_PUBLISH);
        return postService.getAllDraftPosts();
    }

    @Override
    @Transactional
    public Post setUploadedPoster(User user, UUID postId, byte[] image) {
        Post post = postService.getPost(postId);
        checkCanEdit(post, user);
        return replacePoster(post, posterService.store(image), null, null, null);
    }

    @Override
    @Transactional
    public Post setTmdbPoster(User user, UUID postId, TmdbPosterRequest request) {
        Post post = postService.getPost(postId);
        checkCanEdit(post, user); // antes de baixar qualquer coisa
        byte[] image = tmdbService.downloadPoster(request.posterPath());
        Integer season = request.tmdbType() == TmdbType.TV ? request.seasonNumber() : null;
        return replacePoster(post, posterService.store(image), request.tmdbType(), request.tmdbId(), season);
    }

    @Override
    @Transactional
    public Post removePoster(User user, UUID postId) {
        Post post = postService.getPost(postId);
        checkCanEdit(post, user);
        return replacePoster(post, null, null, null, null);
    }

    /** Troca o pôster; os arquivos do anterior só somem depois do commit. */
    private Post replacePoster(Post post, String newKey, TmdbType type, Integer tmdbId, Integer season) {
        posterService.deleteAfterCommit(post.getPosterKey());
        post.setPosterKey(newKey);
        post.setTmdbType(type);
        post.setTmdbId(tmdbId);
        post.setSeasonNumber(season);
        return post;
    }

    /** Autor precisa de POST_EDIT_OWN; outros, de POST_EDIT_ANY. */
    private void checkCanEdit(Post post, User user) {
        if (isOwner(post, user)) {
            authorizationService.checkPermission(user.getId(), POST_EDIT_OWN);
        } else {
            authorizationService.checkPermission(user.getId(), POST_EDIT_ANY);
        }
    }

    private boolean isOwner(Post post, User user) {
        return post.getAuthor().getId().equals(user.getId());
    }
}
