package com.clonair.back;

import com.zaxxer.hikari.HikariConfig;
import java.io.IOException;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.bind.BindHandler;
import org.springframework.boot.context.properties.bind.Bindable;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.context.properties.bind.handler.NoUnboundElementsBindHandler;
import org.springframework.boot.context.properties.source.ConfigurationPropertySources;
import org.springframework.boot.env.PropertiesPropertySourceLoader;
import org.springframework.core.env.EnumerablePropertySource;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.PropertySource;
import org.springframework.core.env.StandardEnvironment;
import org.springframework.core.io.ClassPathResource;

import static org.assertj.core.api.Assertions.assertThat;

/** application.properties real, que los demás tests no cargan. No lee env.properties ni el entorno. */
class ApplicationPropertiesTest {

    @Test
    void defaults_whenVariablesAreMissing_usePort8080AndDoNotLogSql() throws IOException {
        StandardEnvironment environment = environment(Map.of());

        assertThat(environment.getProperty("server.port")).isEqualTo("8080");
        assertThat(environment.getProperty("spring.jpa.show-sql", Boolean.class)).isFalse();
    }

    @Test
    void variables_whenPresent_overrideTheDefaults() throws IOException {
        StandardEnvironment environment = environment(Map.of("APP_PORT", "9090", "SHOW_SQL", "true"));

        assertThat(environment.getProperty("server.port")).isEqualTo("9090");
        assertThat(environment.getProperty("spring.jpa.show-sql", Boolean.class)).isTrue();
    }

    /** Los tests de integración usan application-test.properties: acá se comprueba la configuración real. */
    @Test
    void health_doesNotExposeProbes() throws IOException {
        assertThat(environment(Map.of()).getProperty("management.endpoint.health.probes.enabled", Boolean.class)).isFalse();
    }

    @Test
    void formBodies_areNotReadBeforeTheApp() throws IOException {
        assertThat(environment(Map.of()).getProperty("spring.mvc.formcontent.filter.enabled", Boolean.class)).isFalse();
    }

    /** Una propiedad que no existe se ignora en silencio: hay que comprobar que cada una tenga efecto. */
    @Test
    void datasource_usesOnlyPropertiesThatExist() throws IOException {
        StandardEnvironment environment = environment(Map.of());

        assertThat(((EnumerablePropertySource<?>) environment.getPropertySources().get("application")).getPropertyNames())
                .filteredOn(name -> name.startsWith("spring.datasource.") && !name.startsWith("spring.datasource.hikari."))
                .containsExactlyInAnyOrder("spring.datasource.url", "spring.datasource.username", "spring.datasource.password");
        HikariConfig pool = Binder.get(environment)
                .bind("spring.datasource.hikari", Bindable.of(HikariConfig.class), new NoUnboundElementsBindHandler(BindHandler.DEFAULT))
                .get();
        assertThat(pool.getConnectionTimeout()).isEqualTo(20_000);
    }

    private static StandardEnvironment environment(Map<String, Object> variables) throws IOException {
        StandardEnvironment environment = new StandardEnvironment();
        environment.getPropertySources().forEach(source -> environment.getPropertySources().remove(source.getName()));
        environment.getPropertySources().addLast(new MapPropertySource("variables", variables));
        for (PropertySource<?> source : new PropertiesPropertySourceLoader()
                .load("application", new ClassPathResource("application.properties"))) {
            environment.getPropertySources().addLast(source);
        }
        ConfigurationPropertySources.attach(environment);
        return environment;
    }
}
