package dev.munit.domain.recurring;

import java.time.LocalDate;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * 고정 거래 자동 생성 배치의 오케스트레이터.
 *
 * <p>일부러 트랜잭션을 걸지 않는다. 규칙 한 건당 트랜잭션은
 * {@link RecurringOccurrenceWriter} 가 따로 연다 — 여기에 트랜잭션을 걸면
 * 한 건의 실패가 그날 전체를 되돌린다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RecurringGenerationService {

    private final RecurringRuleRepository recurringRuleRepository;
    private final RecurringOccurrenceWriter writer;

    /**
     * 주어진 날짜의 회차를 생성한다. 스케줄러가 오늘 날짜로 부르고,
     * 테스트와 수동 재실행은 임의 날짜로 부른다.
     *
     * <p><b>지나간 날을 따라잡지 않는다.</b> 서버가 사흘 내려가 있었다면 그 사흘치는
     * 이 메서드를 날짜별로 다시 불러야 만들어진다. PRD 가 "그날 발생할 고정 거래"로
     * 정의한 범위를 그대로 지킨다.
     */
    public GenerationSummary generateFor(LocalDate occurrenceDate) {
        List<RecurringRule> targets = recurringRuleRepository.findGenerationTargets(occurrenceDate);

        Map<GenerationOutcome, Integer> counts = new EnumMap<>(GenerationOutcome.class);
        for (RecurringRule rule : targets) {
            GenerationOutcome outcome;
            try {
                outcome = writer.write(rule.getId(), occurrenceDate);
            } catch (RuntimeException e) {
                // 한 건이 어떤 이유로든 터져도 나머지는 계속 만든다
                log.error("고정 거래 생성 실패. ruleId={}, date={}", rule.getId(), occurrenceDate, e);
                outcome = GenerationOutcome.SKIPPED;
            }
            counts.merge(outcome, 1, Integer::sum);
        }

        GenerationSummary summary = new GenerationSummary(occurrenceDate, targets.size(), counts);
        log.info("고정 거래 배치 완료 — {}", summary);
        return summary;
    }

    /** 배치 한 번의 집계. 운영에서 로그만 보고도 무슨 일이 있었는지 알 수 있게 한다. */
    public record GenerationSummary(
            LocalDate occurrenceDate,
            int candidates,
            Map<GenerationOutcome, Integer> counts
    ) {

        public int count(GenerationOutcome outcome) {
            return counts.getOrDefault(outcome, 0);
        }

        @Override
        public String toString() {
            return "date=%s, 대상=%d, 생성=%d, 회차아님=%d, 기존=%d, 분류삭제=%d, 건너뜀=%d".formatted(
                    occurrenceDate,
                    candidates,
                    count(GenerationOutcome.CREATED),
                    count(GenerationOutcome.NOT_DUE),
                    count(GenerationOutcome.ALREADY_EXISTS),
                    count(GenerationOutcome.CATEGORY_DELETED),
                    count(GenerationOutcome.SKIPPED));
        }
    }
}
