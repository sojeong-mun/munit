package dev.munit.domain.attachment;

import java.io.IOException;
import java.io.InputStream;
import java.util.Iterator;
import java.util.Optional;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import org.springframework.stereotype.Component;

/**
 * 이미지 픽셀 크기만 읽는다 — 전체 디코드가 아니라 헤더만 보는 {@link ImageReader}를 쓴다.
 * JDK 내장 기능이라 별도 의존성이 없다. 못 읽으면(손상된 파일 등) 빈 값 — width·height 는
 * nullable 컬럼이라 저장을 막지 않는다.
 */
@Component
public class ImageDimensionReader {

    public record Dimension(int width, int height) {}

    public Optional<Dimension> read(InputStream in) {
        try (ImageInputStream iis = ImageIO.createImageInputStream(in)) {
            if (iis == null) {
                return Optional.empty();
            }
            Iterator<ImageReader> readers = ImageIO.getImageReaders(iis);
            if (!readers.hasNext()) {
                return Optional.empty();
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(iis, true);
                return Optional.of(new Dimension(reader.getWidth(0), reader.getHeight(0)));
            } catch (IOException e) {
                // mime은 맞지만 헤더가 손상된 파일 — 클래스 주석대로 빈 값으로 넘어간다
                return Optional.empty();
            } finally {
                reader.dispose();
            }
        } catch (IOException e) {
            return Optional.empty();
        }
    }
}
