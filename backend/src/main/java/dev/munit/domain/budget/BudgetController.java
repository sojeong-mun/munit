package dev.munit.domain.budget;

import dev.munit.domain.budget.dto.BudgetCreateRequest;
import dev.munit.domain.budget.dto.BudgetListResponse;
import dev.munit.domain.budget.dto.BudgetResultResponse;
import dev.munit.domain.budget.dto.BudgetStatusResponse;
import dev.munit.domain.budget.dto.BudgetUpdateRequest;
import dev.munit.domain.stats.StatsPeriod;
import dev.munit.security.AuthPrincipal;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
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
@RequestMapping("/api/budgets")
@RequiredArgsConstructor
public class BudgetController {

    private final BudgetService budgetService;

    @GetMapping
    public BudgetListResponse list(@AuthenticationPrincipal AuthPrincipal principal,
                                   @RequestParam StatsPeriod periodUnit,
                                   @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return budgetService.list(principal.userId(), periodUnit, date);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BudgetStatusResponse create(@AuthenticationPrincipal AuthPrincipal principal,
                                       @Valid @RequestBody BudgetCreateRequest request) {
        return budgetService.create(principal.userId(), request);
    }

    @PatchMapping("/{id}")
    public BudgetStatusResponse update(@AuthenticationPrincipal AuthPrincipal principal,
                                       @PathVariable Long id,
                                       @Valid @RequestBody BudgetUpdateRequest request) {
        return budgetService.update(principal.userId(), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        budgetService.delete(principal.userId(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/results")
    public List<BudgetResultResponse> results(@AuthenticationPrincipal AuthPrincipal principal,
                                              @PathVariable Long id,
                                              @RequestParam(defaultValue = "12") int limit) {
        // 파라미터 검증 예외 처리기가 없어 범위는 여기서 맞춘다
        return budgetService.results(principal.userId(), id, Math.clamp(limit, 1, 60));
    }
}
