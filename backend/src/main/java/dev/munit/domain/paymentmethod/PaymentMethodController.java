package dev.munit.domain.paymentmethod;

import dev.munit.domain.paymentmethod.dto.PaymentMethodCreateRequest;
import dev.munit.domain.paymentmethod.dto.PaymentMethodResponse;
import dev.munit.domain.paymentmethod.dto.PaymentMethodUpdateRequest;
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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/payment-methods")
@RequiredArgsConstructor
public class PaymentMethodController {

    private final PaymentMethodService paymentMethodService;

    @GetMapping
    public List<PaymentMethodResponse> findAll(@AuthenticationPrincipal AuthPrincipal principal) {
        return paymentMethodService.findAll(principal.userId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentMethodResponse create(@AuthenticationPrincipal AuthPrincipal principal,
                                        @Valid @RequestBody PaymentMethodCreateRequest request) {
        return paymentMethodService.create(principal.userId(), request);
    }

    @PatchMapping("/{id}")
    public PaymentMethodResponse update(@AuthenticationPrincipal AuthPrincipal principal,
                                        @PathVariable Long id,
                                        @Valid @RequestBody PaymentMethodUpdateRequest request) {
        return paymentMethodService.update(principal.userId(), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal AuthPrincipal principal,
                                       @PathVariable Long id) {
        paymentMethodService.delete(principal.userId(), id);
        return ResponseEntity.noContent().build();
    }
}
