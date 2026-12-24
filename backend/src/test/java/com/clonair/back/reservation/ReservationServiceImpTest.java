package com.clonair.back.reservation;

import com.clonair.back.common.error.BadRequestException;
import com.clonair.back.common.error.ConflictException;
import com.clonair.back.common.error.ForbiddenException;
import com.clonair.back.common.error.NotFoundException;
import com.clonair.back.image.ImageRepository;
import com.clonair.back.property.Property;
import com.clonair.back.property.PropertyRepository;
import com.clonair.back.property.PropertyService;
import com.clonair.back.user.Role;
import com.clonair.back.user.User;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.InstanceOfAssertFactories.type;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Reglas de docs/specs/reservations.md con la fecha fija. */
@ExtendWith(MockitoExtension.class)
class ReservationServiceImpTest {

    /** En UTC ya es 10 de marzo, pero en UTC−12 todavía es 9: «hoy» es el 9. */
    private static final Instant NOW = Instant.parse("2026-03-10T11:59:59Z");
    private static final LocalDate TODAY = LocalDate.parse("2026-03-09");

    @Mock private ReservationRepository reservationRepository;
    @Mock private PropertyRepository propertyRepository;
    @Mock private PropertyService propertyService;
    @Mock private ImageRepository imageRepository;

    private final User guest = User.builder().id("guest").username("guest@test").role(Role.USER).build();
    private final User owner = User.builder().id("owner").username("owner@test").role(Role.OWNER).build();
    private final Property property = new Property();
    private ReservationServiceImp service;

    @BeforeEach
    void setUp() {
        property.setId("property");
        property.setActive(true);
        property.setUser(owner);
        property.setBed(3);
        property.setValue(99.995);
        lenient().when(propertyRepository.findByIdForUpdate("property")).thenReturn(Optional.of(property));
        lenient().when(reservationRepository.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));
        service = serviceAt(NOW);
        authenticate(guest);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void create_whenDatesAreFree_copiesThePriceWithTwoDecimals() {
        ReservationResponse response = service.create(request("2026-04-01", "2026-04-04", 3));

        assertThat(response.nights()).isEqualTo(3);
        assertThat(response.nightlyPrice()).isEqualTo(new BigDecimal("100.00"));
        assertThat(response.total()).isEqualTo(new BigDecimal("300.00"));
        assertThat(response.status()).isEqualTo(ReservationStatus.CONFIRMED);
        assertThat(response.cancellable()).isTrue();
    }

    @ParameterizedTest(name = "{0} a {1}: {2} {3}")
    @CsvSource({
            "2026-03-08, 2026-03-12, checkIn, no puede ser una fecha pasada",
            "2027-03-10, 2027-03-12, checkIn, admite hasta 365 días de anticipación",
            "2026-04-01, 2026-04-01, checkOut, debe ser posterior a la llegada",
            "2026-04-02, 2026-04-01, checkOut, debe ser posterior a la llegada",
            "2026-04-01, 2026-05-02, checkOut, admite hasta 30 noches"})
    void create_whenDatesAreInvalid_reportsTheFieldWithoutLocking(String in, String out, String field, String message) {
        assertThatThrownBy(() -> service.create(request(in, out, 1)))
                .asInstanceOf(type(BadRequestException.class))
                .extracting(BadRequestException::getErrors).isEqualTo(Map.of(field, message));
        verifyNoInteractions(propertyRepository);
    }

    @Test
    void create_whenBothDatesAreInvalid_reportsBoth() {
        assertThatThrownBy(() -> service.create(request("2026-03-01", "2026-02-01", 1)))
                .asInstanceOf(type(BadRequestException.class))
                .extracting(BadRequestException::getErrors)
                .isEqualTo(Map.of("checkIn", "no puede ser una fecha pasada",
                        "checkOut", "debe ser posterior a la llegada"));
    }

    @ParameterizedTest(name = "{0} a {1}")
    @CsvSource({
            "2026-03-09, 2026-03-10", // hoy en UTC−12, una noche
            "2026-04-01, 2026-05-01", // 30 noches
            "2027-03-09, 2027-03-10"}) // 365 días adelante
    void create_whenDatesAreAtTheLimit_accepts(String in, String out) {
        assertThat(service.create(request(in, out, 1)).status()).isEqualTo(ReservationStatus.CONFIRMED);
    }

    @Test
    void create_afterMidnightInUtcMinus12_rejectsThePreviousDay() {
        service = serviceAt(NOW.plusSeconds(1));

        assertThatThrownBy(() -> service.create(request("2026-03-09", "2026-03-10", 1)))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void create_whenGuestsExceedBeds_reportsTheMaximum() {
        assertThatThrownBy(() -> service.create(request("2026-04-01", "2026-04-02", 4)))
                .asInstanceOf(type(BadRequestException.class))
                .extracting(BadRequestException::getErrors).isEqualTo(Map.of("guests", "admite hasta 3"));
    }

    @Test
    void create_whenPropertyIsOwn_throwsForbidden() {
        authenticate(owner);

        assertThatThrownBy(() -> service.create(request("2026-04-01", "2026-04-02", 1)))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void create_whenPropertyIsInactive_throwsNotFound() {
        property.setActive(false);

        assertThatThrownBy(() -> service.create(request("2026-04-01", "2026-04-02", 1)))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void create_whenAdmin_throwsForbidden() {
        authenticate(User.builder().id("admin").role(Role.ADMIN).build());

        assertThatThrownBy(() -> service.create(request("2026-04-01", "2026-04-02", 1)))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void cancel_whenTripStartsAfterToday_keepsTheRowAsCancelled() {
        Reservation reservation = stored(TODAY.plusDays(1), ReservationStatus.CONFIRMED);

        service.cancel("reservation");

        assertThat(reservation.getStatus()).isEqualTo(ReservationStatus.CANCELLED);
    }

    @Test
    void cancel_whenTripStartsToday_throwsConflict() {
        Reservation reservation = stored(TODAY, ReservationStatus.CONFIRMED);

        assertThatThrownBy(() -> service.cancel("reservation")).isInstanceOf(ConflictException.class);
        assertThat(reservation.getStatus()).isEqualTo(ReservationStatus.CONFIRMED);
    }

    @Test
    void cancel_whenAlreadyCancelledAndStarted_doesNothing() {
        Reservation reservation = stored(TODAY, ReservationStatus.CANCELLED);

        service.cancel("reservation");

        assertThat(reservation.getStatus()).isEqualTo(ReservationStatus.CANCELLED);
    }

    @ParameterizedTest(name = "llegada en {0} días, {1}: {2}")
    @CsvSource({"1, CONFIRMED, true", "0, CONFIRMED, false", "1, CANCELLED, false"})
    void getMine_reportsWhetherEachTripCanBeCancelled(int daysAhead, ReservationStatus status, boolean cancellable) {
        when(reservationRepository.findByGuest("guest"))
                .thenReturn(List.of(reservation(TODAY.plusDays(daysAhead), status)));

        assertThat(service.getMine()).extracting(ReservationResponse::cancellable).containsExactly(cancellable);
    }

    private ReservationServiceImp serviceAt(Instant now) {
        return new ReservationServiceImp(reservationRepository, propertyRepository, propertyService, imageRepository,
                Clock.fixed(now, ZoneOffset.UTC));
    }

    private static ReservationRequest request(String checkIn, String checkOut, int guests) {
        return new ReservationRequest("property", LocalDate.parse(checkIn), LocalDate.parse(checkOut), guests);
    }

    private Reservation stored(LocalDate checkIn, ReservationStatus status) {
        Reservation reservation = reservation(checkIn, status);
        when(reservationRepository.findById("reservation")).thenReturn(Optional.of(reservation));
        return reservation;
    }

    private Reservation reservation(LocalDate checkIn, ReservationStatus status) {
        Reservation reservation = new Reservation();
        reservation.setId("reservation");
        reservation.setGuest(guest);
        reservation.setProperty(property);
        reservation.setCheckIn(checkIn);
        reservation.setCheckOut(checkIn.plusDays(2));
        reservation.setStatus(status);
        return reservation;
    }

    private static void authenticate(User user) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }
}
