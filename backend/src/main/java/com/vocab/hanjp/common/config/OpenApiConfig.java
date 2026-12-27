package com.vocab.hanjp.common.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI vocabOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Korean - Japanese Vocabulary API")
                        .description("API cho ứng dụng học từ vựng tiếng Hàn và tiếng Nhật")
                        .version("0.1.0"));
    }
}
