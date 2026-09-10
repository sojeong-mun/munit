package com.munit.api;

import com.munit.api.config.MunitProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(MunitProperties.class)
public class MunitApiApplication {

	public static void main(String[] args) {
		SpringApplication.run(MunitApiApplication.class, args);
	}

}
