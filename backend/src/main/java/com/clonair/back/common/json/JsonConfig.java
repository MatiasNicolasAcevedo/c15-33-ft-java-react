package com.clonair.back.common.json;

import com.fasterxml.jackson.databind.DeserializationFeature;
import org.springframework.boot.autoconfigure.jackson.Jackson2ObjectMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class JsonConfig {

    /** Por defecto, Jackson lee 1.9 como 1 en un campo entero; así da 400 con el nombre del campo. */
    @Bean
    public Jackson2ObjectMapperBuilderCustomizer rejectDecimalsInIntegers() {
        return builder -> builder.featuresToDisable(DeserializationFeature.ACCEPT_FLOAT_AS_INT);
    }
}
