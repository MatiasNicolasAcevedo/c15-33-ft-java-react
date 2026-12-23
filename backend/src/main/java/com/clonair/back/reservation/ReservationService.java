package com.clonair.back.reservation;

import java.util.List;

public interface ReservationService {

    ReservationResponse create(ReservationRequest request);

    List<ReservationResponse> getMine();

    void cancel(String id);

    List<ReservedDatesResponse> getReservedDates(String propertyId);
}
