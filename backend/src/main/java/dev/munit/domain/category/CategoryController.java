package dev.munit.domain.category;

import dev.munit.common.TransactionType;
import dev.munit.domain.category.dto.CategoryCreateRequest;
import dev.munit.domain.category.dto.CategoryReorderRequest;
import dev.munit.domain.category.dto.CategoryResponse;
import dev.munit.domain.category.dto.CategoryUpdateRequest;
import dev.munit.security.AuthPrincipal;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryService categoryService;

    @GetMapping
    public List<CategoryResponse> findAll(@AuthenticationPrincipal AuthPrincipal principal,
                                          @RequestParam(required = false) TransactionType type) {
        return categoryService.findAll(principal.userId(), type);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryResponse create(@AuthenticationPrincipal AuthPrincipal principal,
                                   @Valid @RequestBody CategoryCreateRequest request) {
        return categoryService.create(principal.userId(), request);
    }

    @PatchMapping("/reorder")
    public List<CategoryResponse> reorder(@AuthenticationPrincipal AuthPrincipal principal,
                                          @Valid @RequestBody CategoryReorderRequest request) {
        return categoryService.reorder(principal.userId(), request);
    }

    @PatchMapping("/{id}")
    public CategoryResponse update(@AuthenticationPrincipal AuthPrincipal principal,
                                   @PathVariable Long id,
                                   @Valid @RequestBody CategoryUpdateRequest request) {
        return categoryService.update(principal.userId(), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal AuthPrincipal principal,
                                       @PathVariable Long id) {
        categoryService.delete(principal.userId(), id);
        return ResponseEntity.noContent().build();
    }
}
