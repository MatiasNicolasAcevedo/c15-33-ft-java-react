
package com.clonair.back.property;

import com.clonair.back.common.error.BadRequestException;
import com.clonair.back.reservation.ReservationService;
import com.clonair.back.reservation.ReservedDatesResponse;
import jakarta.validation.Valid;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.WebDataBinder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartHttpServletRequest;

@RestController
@RequiredArgsConstructor
@RequestMapping("v1/api/property")
public class PropertyController {

    private final PropertyService propertyService;
    private final ReservationService reservationService;

    /**
     * Los datos entran solo por el constructor del record. Una lista se manda repitiendo su nombre: con índices
     * ("services[0]") Spring la armaría con huecos nulos o daría 500 si el índice es muy alto.
     */
    @InitBinder("propertyRequest")
    void bindOnlyDeclaredFields(WebDataBinder binder, MultipartHttpServletRequest request) {
        binder.setDeclarativeBinding(true);
        Map<String, String> errors = new HashMap<>();
        Stream.concat(request.getParameterMap().keySet().stream(), request.getMultiFileMap().keySet().stream())
                .filter(name -> name.contains("["))
                .forEach(name -> errors.put(name.substring(0, name.indexOf('[')), "no admite índices en el nombre"));
        if (!errors.isEmpty()) {
            throw new BadRequestException(errors);
        }
    }

    @GetMapping("{id}")
    public ResponseEntity<PropertyResponse> getOne(@PathVariable String id) throws Exception{
        return ResponseEntity.ok(propertyService.getOne(id));
    }

    @GetMapping("{id}/reserved-dates")
    public ResponseEntity<List<ReservedDatesResponse>> getReservedDates(@PathVariable String id) {
        return ResponseEntity.ok(reservationService.getReservedDates(id));
    }

    @GetMapping("user/{id}")
    public ResponseEntity<List<PropertyResponse>> getByUser(@PathVariable String id) throws Exception{
        return ResponseEntity.ok(propertyService.getByUser(id));
    }

    @GetMapping()
    public ResponseEntity<List<PropertyResponse>> getAll() throws Exception{
        return ResponseEntity.ok(propertyService.getAll());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public PropertyResponse register(
            @RequestHeader(name = HttpHeaders.AUTHORIZATION) String token,
            @Validated(PropertyRequest.OnCreate.class) @ModelAttribute PropertyRequest request
    ) throws Exception {
        return propertyService.save(token, request);
    }

    @PutMapping(path = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public void update(
            @PathVariable String id,
            @RequestHeader(name = HttpHeaders.AUTHORIZATION) String token,
            @Valid @ModelAttribute PropertyRequest request
    ) throws Exception {
        propertyService.update(id, token, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id, @RequestHeader(name = HttpHeaders.AUTHORIZATION) String token ) throws Exception{
        propertyService.delete(id, token);
    }

}
