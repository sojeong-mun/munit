package dev.munit.domain.template;

import dev.munit.domain.category.Category;
import dev.munit.domain.category.CategoryRepository;
import dev.munit.domain.paymentmethod.PaymentMethod;
import dev.munit.domain.paymentmethod.PaymentMethodRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 가입 시 전역 템플릿을 사용자 소유 행으로 복제한다.
 * 복제 후에는 템플릿과 연결이 끊기므로, 템플릿 변경이 기존 사용자에게 소급되지 않는다.
 */
@Component
@RequiredArgsConstructor
public class DefaultDataProvisioner {

    private final CategoryTemplateRepository categoryTemplateRepository;
    private final PaymentMethodTemplateRepository paymentMethodTemplateRepository;
    private final CategoryRepository categoryRepository;
    private final PaymentMethodRepository paymentMethodRepository;

    public void provision(Long userId) {
        List<Category> categories = categoryTemplateRepository.findAllByOrderByTypeAscSortOrderAsc()
                .stream()
                .map(t -> Category.fromTemplate(userId, t.getType(), t.getName(), t.getIcon(),
                        t.getColor(), t.getSortOrder()))
                .toList();
        categoryRepository.saveAll(categories);

        List<PaymentMethod> paymentMethods = paymentMethodTemplateRepository.findAllByOrderBySortOrderAsc()
                .stream()
                .map(t -> PaymentMethod.fromTemplate(userId, t.getName(), t.getType(), t.getSortOrder()))
                .toList();
        paymentMethodRepository.saveAll(paymentMethods);
    }
}
