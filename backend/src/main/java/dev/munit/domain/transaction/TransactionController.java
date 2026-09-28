package dev.munit.domain.transaction;

import dev.munit.common.TransactionType;
import dev.munit.domain.transaction.dto.TransactionCreateRequest;
import dev.munit.domain.transaction.dto.TransactionPageResponse;
import dev.munit.domain.transaction.dto.TransactionResponse;
import dev.munit.domain.transaction.dto.TransactionSaveResponse;
import dev.munit.domain.transaction.dto.TransactionUpdateRequest;
import dev.munit.security.AuthPrincipal;
import jakarta.validation.Valid;
import java.time.Instant;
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
@RequestMapping("/api/transactions")
@RequiredArgsConstructor
public class TransactionController {

    private static final int DEFAULT_SIZE = 30;
    private static final int MAX_SIZE = 100;

    private final TransactionService transactionService;

    /**
     * 기간은 반개구간 [from, to). 한 달을 보려면 to 에 다음 달 1일 0시를 넣는다.
     * categoryId·paymentMethodId 는 여러 번 넘겨 다중 필터로 쓴다.
     */
    @GetMapping
    public TransactionPageResponse search(
            @AuthenticationPrincipal AuthPrincipal principal,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @RequestParam(required = false) TransactionType type,
            @RequestParam(required = false) List<Long> categoryId,
            @RequestParam(required = false) List<Long> paymentMethodId,
            @RequestParam(required = false) String cursor,
            @RequestParam(required = false) Integer size) {

        TransactionSearchCondition condition = new TransactionSearchCondition(
                from, to, type, categoryId, paymentMethodId,
                cursor == null ? null : TransactionCursor.decode(cursor),
                clampSize(size));

        return transactionService.search(principal.userId(), condition);
    }

    @GetMapping("/{id}")
    public TransactionResponse findOne(@AuthenticationPrincipal AuthPrincipal principal,
                                       @PathVariable Long id) {
        return transactionService.findOne(principal.userId(), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TransactionSaveResponse create(@AuthenticationPrincipal AuthPrincipal principal,
                                      @Valid @RequestBody TransactionCreateRequest request) {
        return transactionService.create(principal.userId(), request);
    }

    @PatchMapping("/{id}")
    public TransactionSaveResponse update(@AuthenticationPrincipal AuthPrincipal principal,
                                      @PathVariable Long id,
                                      @Valid @RequestBody TransactionUpdateRequest request) {
        return transactionService.update(principal.userId(), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal AuthPrincipal principal,
                                       @PathVariable Long id) {
        transactionService.delete(principal.userId(), id);
        return ResponseEntity.noContent().build();
    }

    private int clampSize(Integer size) {
        if (size == null) {
            return DEFAULT_SIZE;
        }
        return Math.clamp(size, 1, MAX_SIZE);
    }
}
