package com.amonlsantos.rolo_futil.repositories;

import com.amonlsantos.rolo_futil.domain.PostSearch;
import com.amonlsantos.rolo_futil.domain.PostStatus;
import com.amonlsantos.rolo_futil.domain.entities.Post;
import com.amonlsantos.rolo_futil.domain.entities.Tag;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/** Filtros da listagem pública de posts, montados como consultas JPA. */
public final class PostSpecifications {

    private PostSpecifications() {}

    /** Só publicados + os filtros preenchidos. */
    public static Specification<Post> publishedMatching(PostSearch search) {
        List<Specification<Post>> specs = new ArrayList<>();
        specs.add(published());
        if (!search.categoryIds().isEmpty()) specs.add(categoryIn(search.categoryIds()));
        search.tagIds().stream().distinct().forEach(tagId -> specs.add(hasTag(tagId)));
        if (search.from() != null) specs.add(publishedFrom(search.from()));
        if (search.to() != null) specs.add(publishedTo(search.to()));
        return Specification.allOf(specs);
    }

    static Specification<Post> published() {
        return (root, query, cb) -> cb.equal(root.get("status"), PostStatus.PUBLISHED);
    }

    static Specification<Post> categoryIn(List<UUID> categoryIds) {
        return (root, query, cb) -> root.get("category").get("id").in(categoryIds);
    }

    /** exists (post tem a tag): um por tag, então várias tags = o post precisa ter todas. */
    static Specification<Post> hasTag(UUID tagId) {
        return (root, query, cb) -> {
            Subquery<UUID> sub = query.subquery(UUID.class);
            Root<Post> post = sub.from(Post.class);
            Join<Post, Tag> tag = post.join("tags");
            sub.select(post.get("id")).where(
                    cb.equal(post.get("id"), root.get("id")),
                    cb.equal(tag.get("id"), tagId));
            return cb.exists(sub);
        };
    }

    static Specification<Post> publishedFrom(LocalDate from) {
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("publishedAt"), from.atStartOfDay());
    }

    /** Até o fim do dia `to` (inclusivo). */
    static Specification<Post> publishedTo(LocalDate to) {
        return (root, query, cb) -> cb.lessThan(root.get("publishedAt"), to.plusDays(1).atStartOfDay());
    }
}
