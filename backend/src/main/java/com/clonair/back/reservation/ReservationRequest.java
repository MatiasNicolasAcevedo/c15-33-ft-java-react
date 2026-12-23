package com.clonair.back.reservation;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.LocalDate;

/** Las reglas que dependen de «hoy» o de la propiedad las comprueba ReservationServiceImp. */
public record ReservationRequest(
        @NotBlank(message = "es obligatorio")
        String propertyId,

        @NotNull(message = "es obligatorio")
        LocalDate checkIn,

        @NotNull(message = "es obligatorio")
        LocalDate checkOut,

        @NotNull(message = "es obligatorio")
        @Positive(message = "debe ser mayor a 0")
        Integer guests
) { }
