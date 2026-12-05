package com.amonlsantos.rolo_futil.repositories;

import com.amonlsantos.rolo_futil.domain.PostStatus;
import com.amonlsantos.rolo_futil.domain.entities.Post;
import com.amonlsantos.rolo_futil.domain.entities.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PostRepository extends JpaRepository<Post, UUID>, JpaSpecificationExecutor<Post> {

    /** Listagem com filtros (ver PostSpecifications): autor e categoria vêm na mesma consulta. */
    @Override
    @EntityGraph(attributePaths = {"author", "category"})
    Page<Post> findAll(Specification<Post> spec, Pageable pageable);

    // Rascunhos
    List<Post> findAllByAuthorAndStatusOrderByUpdatedAtDesc(User author, PostStatus status);
    List<Post> findAllByStatusOrderByUpdatedAtDesc(PostStatus status);

    /** Maior número de rolo já usado (0 se nenhum). Inclui posts despublicados, então números nunca se repetem. */
    @Query("select coalesce(max(p.sequenceNumber), 0) from Post p")
    int findMaxSequenceNumber();

    @Query("select p.posterKey from Post p where p.posterKey is not null")
    List<String> findAllPosterKeys();
}
