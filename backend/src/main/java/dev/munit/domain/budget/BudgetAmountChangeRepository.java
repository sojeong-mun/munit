package dev.munit.domain.budget;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BudgetAmountChangeRepository extends JpaRepository<BudgetAmountChange, Long> {

    List<BudgetAmountChange> findByBudgetIdInOrderByEffectiveAtAsc(Collection<Long> budgetIds);
}
