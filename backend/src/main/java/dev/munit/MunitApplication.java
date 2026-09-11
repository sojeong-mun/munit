package dev.munit;

import dev.munit.config.MunitProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(MunitProperties.class)
public class MunitApplication {

    public static void main(String[] args) {
        SpringApplication.run(MunitApplication.class, args);
    }
}
