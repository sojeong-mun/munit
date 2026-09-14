package dev.munit.domain.recurring;

import dev.munit.common.TransactionType;
import dev.munit.domain.recurring.dto.RecurringRuleActiveRequest;
import dev.munit.domain.recurring.dto.RecurringRuleCreateRequest;
import dev.munit.domain.recurring.dto.RecurringRuleResponse;
import dev.munit.domain.recurring.dto.RecurringRuleUpdateRequest;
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

/**
 * 고정 거래 규칙 관리 API. 스케줄러가 읽는 규칙을 사람이 만드는 쪽이다.
 *
 * <p>활성 토글만 {@code PATCH /{id}/active} 로 떼어 놓았다. 목록의 스위치 한 번에
 * 금액·주기·기간까지 다시 보내게 하면, 다른 창에서 먼저 저장한 수정이 조용히 덮인다.
 */
@RestController
@RequestMapping("/api/recurring-rules")
@RequiredArgsConstructor
public class RecurringRuleController {

    private final RecurringRuleService recurringRuleService;

    /**
     * 기본 목록은 활성·중지 규칙이다(#6). 종료된 규칙은 {@code includeEnded=true} 로만 보인다.
     */
    @GetMapping
    public List<RecurringRuleResponse> findAll(
            @AuthenticationPrincipal AuthPrincipal principal,
            @RequestParam(required = false) TransactionType type,
            @RequestParam(defaultValue = "false") boolean includeEnded) {
        return recurringRuleService.findAll(principal.userId(), type, includeEnded);
    }

    @GetMapping("/{id}")
    public RecurringRuleResponse findOne(@AuthenticationPrincipal AuthPrincipal principal,
                                         @PathVariable Long id) {
        return recurringRuleService.findOne(principal.userId(), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RecurringRuleResponse create(@AuthenticationPrincipal AuthPrincipal principal,
                                        @Valid @RequestBody RecurringRuleCreateRequest request) {
        return recurringRuleService.create(principal.userId(), request);
    }

    @PatchMapping("/{id}")
    public RecurringRuleResponse update(@AuthenticationPrincipal AuthPrincipal principal,
                                        @PathVariable Long id,
                                        @Valid @RequestBody RecurringRuleUpdateRequest request) {
        return recurringRuleService.update(principal.userId(), id, request);
    }

    @PatchMapping("/{id}/active")
    public RecurringRuleResponse changeActive(@AuthenticationPrincipal AuthPrincipal principal,
                                              @PathVariable Long id,
                                              @Valid @RequestBody RecurringRuleActiveRequest request) {
        return recurringRuleService.changeActive(principal.userId(), id, request.active());
    }

    /** 규칙만 지운다. 이미 만들어진 거래는 남는다 — 지우면 과거 집계가 바뀐다. */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal AuthPrincipal principal,
                                       @PathVariable Long id) {
        recurringRuleService.delete(principal.userId(), id);
        return ResponseEntity.noContent().build();
    }
}
