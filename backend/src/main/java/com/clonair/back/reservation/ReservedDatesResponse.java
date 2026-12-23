package com.clonair.back.reservation;

import java.time.LocalDate;

/** Es público: no agregar datos del huésped ni de la reserva. */
public record ReservedDatesResponse(LocalDate checkIn, LocalDate checkOut) { }
