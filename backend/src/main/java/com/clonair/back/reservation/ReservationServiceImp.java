package com.clonair.back.reservation;

import com.clonair.back.common.error.BadRequestException;
import com.clonair.back.common.error.ConflictException;
import com.clonair.back.common.error.ForbiddenException;
import com.clonair.back.common.error.NotFoundException;
import com.clonair.back.image.ImageRepository;
import com.clonair.back.image.ImageRepository.PropertyImageId;
import com.clonair.back.location.Location;
import com.clonair.back.property.Property;
import com.clonair.back.property.PropertyRepository;
import com.clonair.back.property.PropertyService;
import com.clonair.back.user.Role;
import com.clonair.back.user.User;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import static com.clonair.back.security.utils.Utils.obtenerUsuarioActual;

/** Reglas en docs/specs/reservations.md. */
@Service
@RequiredArgsConstructor
public class ReservationServiceImp implements ReservationService {

    static final int MAX_NIGHTS = 30;
    static final int MAX_DAYS_AHEAD = 365;

    private final ReservationRepository reservationRepository;
    private final PropertyRepository propertyRepository;
    private final PropertyService propertyService;
    private final ImageRepository imageRepository;
    private final Clock clock;

    @Override
    @Transactional
    public ReservationResponse create(ReservationRequest request) {
        User guest = requireGuest();
        LocalDate today = today();
        validateDates(request, today);

        // Tiene que ser la primera lectura de la transacción: con REPEATABLE READ, una lectura anterior
        // fijaría la foto de los datos y existsOverlap no vería la reserva que otro acaba de confirmar.
        Property property = propertyRepository.findByIdForUpdate(request.propertyId())
                // La app no crea propiedades sin dueño; si hay una, nadie puede recibir al huésped.
                .filter(found -> found.isActive() && found.getUser() != null)
                .orElseThrow(() -> new NotFoundException("Property not found"));

        if (property.getUser().getId().equals(guest.getId())) {
            throw new ForbiddenException("No se puede reservar una propiedad propia");
        }
        if (request.guests() > property.getBed()) {
            throw new BadRequestException(Map.of("guests", "admite hasta " + property.getBed()));
        }
        if (reservationRepository.existsOverlap(property.getId(), request.checkIn(), request.checkOut())) {
            throw new ConflictException("Esas fechas ya están reservadas");
        }

        BigDecimal nightlyPrice = BigDecimal.valueOf(property.getValue()).setScale(2, RoundingMode.HALF_UP);
        Reservation reservation = new Reservation();
        reservation.setGuest(guest);
        reservation.setProperty(property);
        reservation.setCheckIn(request.checkIn());
        reservation.setCheckOut(request.checkOut());
        reservation.setGuests(request.guests());
        reservation.setNightlyPrice(nightlyPrice);
        reservation.setTotal(nightlyPrice.multiply(BigDecimal.valueOf(nights(request.checkIn(), request.checkOut()))));
        reservation.setStatus(ReservationStatus.CONFIRMED);
        reservation.setCreatedAt(clock.instant());

        return toResponses(List.of(store(reservation)), today).get(0);
    }

    /** Un ADMIN puede borrar al huésped mientras reserva: a partir de ahí su sesión ya no vale. */
    private Reservation store(Reservation reservation) {
        try {
            // Con flush la base responde acá y no al confirmar la transacción, fuera de este método.
            return reservationRepository.saveAndFlush(reservation);
        } catch (DataIntegrityViolationException exception) {
            // La propiedad está bloqueada y los demás datos, validados: solo puede faltar el huésped.
            throw new BadCredentialsException("The guest no longer exists", exception);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReservationResponse> getMine() {
        return toResponses(reservationRepository.findByGuest(requireGuest().getId()), today());
    }

    @Override
    @Transactional
    public void cancel(String id) {
        User guest = requireGuest();
        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Reservation not found"));

        if (!reservation.getGuest().getId().equals(guest.getId())) {
            throw new ForbiddenException("No tiene permiso para cancelar esta reserva");
        }
        if (reservation.getStatus() == ReservationStatus.CANCELLED) {
            return;
        }
        if (!isCancellable(reservation, today())) {
            throw new ConflictException("El viaje ya empezó y no se puede cancelar");
        }
        reservation.setStatus(ReservationStatus.CANCELLED);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReservedDatesResponse> getReservedDates(String propertyId) {
        return reservationRepository.findReservedDates(propertyService.findVisible(propertyId).getId(), today());
    }

    /** «Hoy» en UTC−12, la última zona en cambiar de día: ninguna fecha local actual cuenta como pasada. */
    private LocalDate today() {
        return LocalDate.now(clock.withZone(ZoneOffset.ofHours(-12)));
    }

    private User requireGuest() {
        User user = obtenerUsuarioActual()
                .orElseThrow(() -> new AuthenticationCredentialsNotFoundException("Authentication is required"));
        if (user.getRole() == Role.ADMIN) {
            throw new ForbiddenException("Un ADMIN no tiene reservas");
        }
        return user;
    }

    private void validateDates(ReservationRequest request, LocalDate today) {
        Map<String, String> errors = new LinkedHashMap<>();
        if (request.checkIn().isBefore(today)) {
            errors.put("checkIn", "no puede ser una fecha pasada");
        } else if (request.checkIn().isAfter(today.plusDays(MAX_DAYS_AHEAD))) {
            errors.put("checkIn", "admite hasta " + MAX_DAYS_AHEAD + " días de anticipación");
        }
        long nights = nights(request.checkIn(), request.checkOut());
        if (nights < 1) {
            errors.put("checkOut", "debe ser posterior a la llegada");
        } else if (nights > MAX_NIGHTS) {
            errors.put("checkOut", "admite hasta " + MAX_NIGHTS + " noches");
        }
        if (!errors.isEmpty()) {
            throw new BadRequestException(errors);
        }
    }

    private static long nights(LocalDate checkIn, LocalDate checkOut) {
        return ChronoUnit.DAYS.between(checkIn, checkOut);
    }

    private static boolean isCancellable(Reservation reservation, LocalDate today) {
        return reservation.getStatus() == ReservationStatus.CONFIRMED && reservation.getCheckIn().isAfter(today);
    }

    private List<ReservationResponse> toResponses(List<Reservation> reservations, LocalDate today) {
        List<String> propertyIds = reservations.stream().map(r -> r.getProperty().getId()).distinct().toList();
        Map<String, String> covers = imageRepository.findIdsByProperties(propertyIds).stream()
                .collect(Collectors.toMap(PropertyImageId::getPropertyId, PropertyImageId::getImageId,
                        (first, other) -> first));
        return reservations.stream().map(r -> toResponse(r, covers.get(r.getProperty().getId()), today)).toList();
    }

    private ReservationResponse toResponse(Reservation reservation, String imageId, LocalDate today) {
        Property property = reservation.getProperty();
        Location location = property.getLocation();
        return new ReservationResponse(
                reservation.getId(),
                property.getId(),
                property.getTitle(),
                property.isActive(),
                location == null ? null : location.getCity(),
                location == null ? null : location.getCountry(),
                imageId,
                reservation.getCheckIn(),
                reservation.getCheckOut(),
                nights(reservation.getCheckIn(), reservation.getCheckOut()),
                reservation.getGuests(),
                reservation.getNightlyPrice(),
                reservation.getTotal(),
                reservation.getStatus(),
                isCancellable(reservation, today)
        );
    }
}
