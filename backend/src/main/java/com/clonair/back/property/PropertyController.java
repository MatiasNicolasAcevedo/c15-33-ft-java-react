
package com.clonair.back.property;

import com.clonair.back.reservation.ReservationService;
import com.clonair.back.reservation.ReservedDatesResponse;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.WebDataBinder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("v1/api/property")
public class PropertyController {

    private final PropertyService propertyService;
    private final ReservationService reservationService;

    /** Los datos entran solo por el constructor del record: sin esto, un nombre como "services[0]" da 500. */
    @InitBinder
    void bindOnlyDeclaredFields(WebDataBinder binder) {
        binder.setDeclarativeBinding(true);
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
