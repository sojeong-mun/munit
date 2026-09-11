package dev.munit.domain.template;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentMethodTemplateRepository extends JpaRepository<PaymentMethodTemplate, Long> {

    List<PaymentMethodTemplate> findAllByOrderBySortOrderAsc();
}
