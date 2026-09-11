package dev.munit.domain.template;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryTemplateRepository extends JpaRepository<CategoryTemplate, Long> {

    List<CategoryTemplate> findAllByOrderByTypeAscSortOrderAsc();
}
