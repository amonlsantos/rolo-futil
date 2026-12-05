package com.amonlsantos.rolo_futil.controllers;

import com.amonlsantos.rolo_futil.services.AuthorizationService;
import static com.amonlsantos.rolo_futil.domain.Permission.TAXONOMY_MANAGE;
import com.amonlsantos.rolo_futil.domain.dtos.CategoryDto;
import com.amonlsantos.rolo_futil.domain.dtos.CreateCategoryRequest;
import com.amonlsantos.rolo_futil.domain.entities.Category;
import com.amonlsantos.rolo_futil.mappers.CategoryMapper;
import com.amonlsantos.rolo_futil.services.CategoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/categories")
@RequiredArgsConstructor
public class CategoryController {
    private final CategoryService categoryService;
    private final CategoryMapper categoryMapper;
    private final AuthorizationService authorizationService;


    @GetMapping
    public ResponseEntity<List<CategoryDto>> listCategories() {
        List<CategoryDto> categories = categoryService.listCategories().stream().map(categoryMapper::toDto).toList();

        return ResponseEntity.ok(categories);
    }

    @PostMapping
    public ResponseEntity<CategoryDto> createCategory(@RequestAttribute UUID userId,
                                                      @Valid @RequestBody CreateCategoryRequest createCategoryRequest) {
        authorizationService.checkPermission(userId, TAXONOMY_MANAGE);
        Category categoryToCreate = categoryMapper.toEntity(createCategoryRequest);
        Category savedCategory = categoryService.createCategory(categoryToCreate);
        return new ResponseEntity<>(
                categoryMapper.toDto(savedCategory),
                HttpStatus.CREATED
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCategory(@RequestAttribute UUID userId, @PathVariable UUID id) {
        authorizationService.checkPermission(userId, TAXONOMY_MANAGE);
        categoryService.deleteCategory(id);
        return ResponseEntity.noContent().build();
    }

}