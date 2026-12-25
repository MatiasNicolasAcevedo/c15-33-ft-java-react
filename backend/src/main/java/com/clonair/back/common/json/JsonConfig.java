package com.clonair.back.common.json;

import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.converter.HttpMessageConverters;
import org.springframework.http.converter.yaml.JacksonYamlHttpMessageConverter;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import tools.jackson.databind.DeserializationFeature;

@Configuration
public class JsonConfig implements WebMvcConfigurer {

    /** Por defecto, Jackson lee 1.9 como 1 en un campo entero; así da 400 con el nombre del campo. */
    @Bean
    public JsonMapperBuilderCustomizer rejectDecimalsInIntegers() {
        return builder -> builder.disable(DeserializationFeature.ACCEPT_FLOAT_AS_INT);
    }

    /**
     * springdoc trae la biblioteca de YAML, y con ella Spring aceptaría cuerpos en ese formato, también sin sesión.
     * Leer un texto largo en YAML tarda cada vez más que en proporción a su tamaño: pocos pedidos saturan el servidor.
     */
    @Override
    public void configureMessageConverters(HttpMessageConverters.ServerBuilder builder) {
        builder.configureMessageConvertersList(converters ->
                converters.removeIf(converter -> converter instanceof JacksonYamlHttpMessageConverter));
    }
}
