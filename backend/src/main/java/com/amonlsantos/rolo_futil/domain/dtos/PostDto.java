package com.amonlsantos.rolo_futil.domain.dtos;

import com.amonlsantos.rolo_futil.domain.PostStatus;
import com.amonlsantos.rolo_futil.domain.TmdbType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Set;
import java.util.UUID;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class PostDto {
    private UUID id;
    private String title;
    private String content;
    private CategoryDto category;
    private Set<TagDto> tags;
    private AuthorDto author;
    private Integer readingTime;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private PostStatus status;
    /** Número do rolo (#N); null enquanto nunca publicado. */
    private Integer sequenceNumber;
    private LocalDateTime publishedAt;
    /** Pôster 780px (página do post) e 300px (card); null sem pôster. */
    private String posterUrl;
    private String posterThumbUrl;
    private TmdbType tmdbType;
    private Integer tmdbId;
    private Integer seasonNumber;
}

