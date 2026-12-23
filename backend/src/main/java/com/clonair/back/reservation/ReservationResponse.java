package com.clonair.back.reservation;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ReservationResponse(
        String id,
        String propertyId,
        String propertyTitle,
        boolean propertyActive,
        String city,
        String country,
        String imageId, // Primera foto, o null. Se sirve en GET /v1/api/img/{id}.
        LocalDate checkIn,
        LocalDate checkOut,
        long nights,
        int guests,
        BigDecimal nightlyPrice,
        BigDecimal total,
        ReservationStatus status,
        boolean cancellable
) { }
