package com.clonair.back.reservation;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface ReservationRepository extends JpaRepository<Reservation, String> {

    /** Salir y entrar el mismo día no es un choque. */
    @Query("""
            select count(r) > 0 from Reservation r
            where r.property.id = :propertyId and r.status = ReservationStatus.CONFIRMED
            and r.checkIn < :checkOut and r.checkOut > :checkIn""")
    boolean existsOverlap(String propertyId, LocalDate checkIn, LocalDate checkOut);

    boolean existsByGuestIdAndPropertyId(String guestId, String propertyId);

    @Query("""
            select new com.clonair.back.reservation.ReservedDatesResponse(r.checkIn, r.checkOut) from Reservation r
            where r.property.id = :propertyId and r.status = ReservationStatus.CONFIRMED
            and r.checkOut > :today order by r.checkIn""")
    List<ReservedDatesResponse> findReservedDates(String propertyId, LocalDate today);

    @Query("""
            select r from Reservation r join fetch r.property p left join fetch p.location left join fetch p.user
            where r.guest.id = :guestId order by r.checkIn, r.createdAt""")
    List<Reservation> findByGuest(String guestId);
}
