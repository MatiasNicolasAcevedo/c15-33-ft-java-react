package com.clonair.back;

import java.net.URI;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.test.web.servlet.client.EntityExchangeResult;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.springframework.test.web.servlet.client.RestTestClient.RequestBodySpec;

/**
 * Pedidos HTTP reales a la app levantada por un test de integración. Devuelve la respuesta tal como llega, también
 * con un error, para que cada test compruebe el estado, los encabezados y el cuerpo.
 */
public class ApiClient {
    private final URI baseUrl;
    private final RestTestClient client;

    public ApiClient(int port) {
        baseUrl = URI.create("http://localhost:" + port);
        // HttpURLConnection pierde el cuerpo del 401 de un POST y descarta Origin; el cliente HTTP del JDK, no.
        client = RestTestClient.bindToServer(new JdkClientHttpRequestFactory()).baseUrl(baseUrl.toString()).build();
    }

    public <T> ResponseEntity<T> get(String path, Class<T> responseType) {
        return exchange(path, HttpMethod.GET, HttpEntity.EMPTY, responseType);
    }

    /** Para una dirección ya codificada, que se manda sin cambios. */
    public <T> ResponseEntity<T> get(URI path, Class<T> responseType) {
        return send(client.method(HttpMethod.GET).uri(baseUrl.resolve(path)), HttpEntity.EMPTY, responseType);
    }

    /** {@code body} puede ser un {@link HttpEntity}, si el pedido lleva encabezados. */
    public <T> ResponseEntity<T> post(String path, Object body, Class<T> responseType) {
        HttpEntity<?> request = body instanceof HttpEntity<?> entity ? entity : new HttpEntity<>(body);
        return exchange(path, HttpMethod.POST, request, responseType);
    }

    public <T> ResponseEntity<T> exchange(String path, HttpMethod method, HttpEntity<?> request, Class<T> responseType) {
        return send(client.method(method).uri(path), request, responseType);
    }

    private <T> ResponseEntity<T> send(RequestBodySpec spec, HttpEntity<?> request, Class<T> responseType) {
        spec.headers(headers -> headers.putAll(request.getHeaders()));
        if (request.getBody() != null) {
            spec.body(request.getBody());
        }
        EntityExchangeResult<T> result = spec.exchange().returnResult(responseType);
        return ResponseEntity.status(result.getStatus()).headers(result.getResponseHeaders()).body(result.getResponseBody());
    }
}
