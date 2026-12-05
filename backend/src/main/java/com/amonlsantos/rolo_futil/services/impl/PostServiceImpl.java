package com.amonlsantos.rolo_futil.services.impl;

import com.amonlsantos.rolo_futil.domain.CreatePostRequest;
import com.amonlsantos.rolo_futil.domain.PostSearch;
import com.amonlsantos.rolo_futil.domain.PostStatus;
import com.amonlsantos.rolo_futil.domain.UpdatePostRequest;
import com.amonlsantos.rolo_futil.domain.entities.Category;
import com.amonlsantos.rolo_futil.domain.entities.Counter;
import com.amonlsantos.rolo_futil.domain.entities.Post;
import com.amonlsantos.rolo_futil.domain.entities.Tag;
import com.amonlsantos.rolo_futil.domain.entities.User;
import com.amonlsantos.rolo_futil.repositories.CounterRepository;
import com.amonlsantos.rolo_futil.repositories.PostRepository;
import com.amonlsantos.rolo_futil.repositories.PostSpecifications;
import com.amonlsantos.rolo_futil.services.CategoryService;
import com.amonlsantos.rolo_futil.services.PostService;
import com.amonlsantos.rolo_futil.services.TagService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PostServiceImpl implements PostService {

    private static final String POST_SEQUENCE = "post_sequence";

    public static final int MAX_PAGE_SIZE = 48;
    private static final int MAX_FILTER_IDS = 20;

    private final PostRepository postRepository;
    private final CounterRepository counterRepository;
    private final CategoryService categoryService;
    private final TagService tagService;

    @Override
    public Post getPost(UUID id) {
        return postRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Post does not exist with ID " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Post> searchPublished(PostSearch search, int page, int size, boolean oldestFirst) {
        if (page < 0) throw new IllegalArgumentException("page deve ser 0 ou maior");
        if (size < 1 || size > MAX_PAGE_SIZE) throw new IllegalArgumentException("size deve ficar entre 1 e " + MAX_PAGE_SIZE);
        if (search.categoryIds().size() > MAX_FILTER_IDS || search.tagIds().size() > MAX_FILTER_IDS) {
            throw new IllegalArgumentException("No máximo " + MAX_FILTER_IDS + " categorias e " + MAX_FILTER_IDS + " tags por busca");
        }
        if (search.from() != null && search.to() != null && search.from().isAfter(search.to())) {
            throw new IllegalArgumentException("A data inicial deve ser anterior ou igual à final");
        }
        Sort sort = Sort.by(oldestFirst ? Sort.Direction.ASC : Sort.Direction.DESC, "sequenceNumber");
        return postRepository.findAll(PostSpecifications.publishedMatching(search), PageRequest.of(page, size, sort));
    }

    @Override
    public List<Post> getDraftPosts(User user) {
        return postRepository.findAllByAuthorAndStatusOrderByUpdatedAtDesc(user, PostStatus.DRAFT);
    }

    @Override
    public List<Post> getAllDraftPosts() {
        return postRepository.findAllByStatusOrderByUpdatedAtDesc(PostStatus.DRAFT);
    }

    @Override
    @Transactional
    public Post createPost(User user, CreatePostRequest createPostRequest) {
        Post newPost = new Post();
        newPost.setTitle(createPostRequest.getTitle());
        newPost.setContent(createPostRequest.getContent());
        newPost.setStatus(PostStatus.DRAFT); // publicar só via publishPost
        newPost.setAuthor(user);

        Category category = categoryService.getCategoryById(createPostRequest.getCategoryId());
        newPost.setCategory(category);

        Set<UUID> tagIds = createPostRequest.getTagIds();
        List<Tag> tags = tagService.getTagByIds(tagIds);
        newPost.setTags(new HashSet<>(tags));

        return postRepository.save(newPost);
    }

    @Override
    @Transactional
    public Post updatePost(UUID id, UpdatePostRequest updatePostRequest) {
        Post existingPost = getPost(id);

        existingPost.setTitle(updatePostRequest.getTitle());
        existingPost.setContent(updatePostRequest.getContent());

        UUID updatePostRequestCategoryId = updatePostRequest.getCategoryId();
        if (!existingPost.getCategory().getId().equals(updatePostRequestCategoryId)) {
            Category newCategory = categoryService.getCategoryById(updatePostRequestCategoryId);
            existingPost.setCategory(newCategory);
        }

        Set<UUID> existingTagIds = existingPost.getTags().stream().map(Tag::getId).collect(Collectors.toSet());
        Set<UUID> updatePostRequestTagIds = updatePostRequest.getTagIds();
        if (!existingTagIds.equals(updatePostRequestTagIds)) {
            List<Tag> newTags = tagService.getTagByIds(updatePostRequestTagIds);
            existingPost.setTags(new HashSet<>(newTags));
        }

        return postRepository.save(existingPost);
    }

    @Override
    @Transactional
    public Post publishPost(UUID id) {
        Post post = getPost(id);
        if (post.getSequenceNumber() == null) {
            post.setSequenceNumber(nextSequenceNumber());
            post.setPublishedAt(LocalDateTime.now());
        }
        post.setStatus(PostStatus.PUBLISHED);
        return postRepository.save(post);
    }

    @Override
    @Transactional
    public Post unpublishPost(UUID id) {
        Post post = getPost(id);
        post.setStatus(PostStatus.DRAFT); // mantém sequenceNumber e publishedAt
        return postRepository.save(post);
    }

    @Transactional
    @Override
    public void deletePost(UUID id) {
        Post post = getPost(id);
        postRepository.delete(post);
    }

    /**
     * Próximo número de rolo. O contador fica travado até o fim da transação, então duas
     * publicações simultâneas nunca recebem o mesmo número; e como ele só cresce, números
     * de posts excluídos não são reaproveitados.
     */
    private int nextSequenceNumber() {
        Counter counter = counterRepository.findForUpdate(POST_SEQUENCE)
                .orElseGet(() -> counterRepository.saveAndFlush(
                        new Counter(POST_SEQUENCE, postRepository.findMaxSequenceNumber())));
        counter.setValue(counter.getValue() + 1);
        counterRepository.save(counter);
        return counter.getValue();
    }
}
