package com.clonair.back.common.json;

import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.databind.DeserializationFeature;

@Configuration
public class JsonConfig {

    /** Por defecto, Jackson lee 1.9 como 1 en un campo entero; así da 400 con el nombre del campo. */
    @Bean
    public JsonMapperBuilderCustomizer rejectDecimalsInIntegers() {
        return builder -> builder.disable(DeserializationFeature.ACCEPT_FLOAT_AS_INT);
    }
}
