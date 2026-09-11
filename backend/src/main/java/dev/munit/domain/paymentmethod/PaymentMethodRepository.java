package dev.munit.domain.paymentmethod;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentMethodRepository extends JpaRepository<PaymentMethod, Long> {

    List<PaymentMethod> findByUserIdAndDeletedAtIsNullOrderBySortOrderAscIdAsc(Long userId);

    Optional<PaymentMethod> findByIdAndUserIdAndDeletedAtIsNull(Long id, Long userId);

    List<PaymentMethod> findByUserIdAndIdIn(Long userId, Collection<Long> ids);

    boolean existsByUserIdAndNameAndDeletedAtIsNull(Long userId, String name);

    long countByUserIdAndDeletedAtIsNull(Long userId);
}
