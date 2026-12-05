package com.amonlsantos.rolo_futil.controllers;

import com.amonlsantos.rolo_futil.services.AuthorizationService;
import static com.amonlsantos.rolo_futil.domain.Permission.TAXONOMY_MANAGE;
import com.amonlsantos.rolo_futil.domain.dtos.CreateTagsRequest;
import com.amonlsantos.rolo_futil.domain.dtos.TagResponse;
import com.amonlsantos.rolo_futil.domain.entities.Tag;
import com.amonlsantos.rolo_futil.mappers.TagMapper;
import com.amonlsantos.rolo_futil.services.TagService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/tags")
@RequiredArgsConstructor
public class TagController {
    private final TagService tagService;
    private final TagMapper tagMapper;
    private final AuthorizationService authorizationService;

    @GetMapping
    public ResponseEntity<List<TagResponse>> getAllTags() {
        List<Tag> tags = tagService.getAllTags();
        return ResponseEntity.ok(tagMapper.toTagResponseList(tags));
    }

    @PostMapping
    public ResponseEntity<List<TagResponse>> createTags(@RequestAttribute UUID userId,
                                                        @Valid @RequestBody CreateTagsRequest createTagsRequest) {
        authorizationService.checkPermission(userId, TAXONOMY_MANAGE);
        List<Tag> savedTags = tagService.createTags(createTagsRequest.getNames());
        List<TagResponse> createdTagResponses = savedTags.stream().map(tagMapper::toTagResponse).toList();
        return new ResponseEntity<>(
                createdTagResponses,
                HttpStatus.CREATED
        );
    }

    @DeleteMapping(path = "/{id}")
    public ResponseEntity<Void> deleteTag(@RequestAttribute UUID userId, @PathVariable UUID id) {
        authorizationService.checkPermission(userId, TAXONOMY_MANAGE);
        tagService.deleteTag(id);
        return ResponseEntity.noContent().build();
    }

}
