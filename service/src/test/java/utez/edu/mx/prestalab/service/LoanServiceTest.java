package utez.edu.mx.prestalab.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import utez.edu.mx.prestalab.dto.LoanRequest;
import utez.edu.mx.prestalab.model.*;
import utez.edu.mx.prestalab.repository.EquipmentRepository;
import utez.edu.mx.prestalab.repository.LoanRepository;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class LoanServiceTest {

    private LoanRepository loanRepository;
    private EquipmentRepository equipmentRepository;
    private LoanService loanService;
    private User alumno;
    private User encargado;
    private Equipment equipment;

    @BeforeEach
    void setUp() {
        loanRepository = mock(LoanRepository.class);
        equipmentRepository = mock(EquipmentRepository.class);
        loanService = new LoanService(loanRepository, equipmentRepository);
        alumno = user(1L, Role.ALUMNO);
        encargado = user(2L, Role.ENCARGADO);
        equipment = new Equipment();
        equipment.setName("Laptop");
        equipment.setStatus(EquipmentStatus.DISPONIBLE);
        when(equipmentRepository.findById(10L)).thenReturn(Optional.of(equipment));
        when(loanRepository.save(any(Loan.class))).thenAnswer(i -> i.getArgument(0));
    }

    @Test
    void creaSolicitudValida() {
        Loan loan = loanService.create(alumno, request(LocalDate.now(), LocalDate.now().plusDays(3)));
        assertEquals(LoanStatus.PENDIENTE, loan.getStatus());
        assertEquals(alumno, loan.getUser());
    }

    @Test
    void rechazaFechaDeInicioEnElPasado() {
        assertStatus(HttpStatus.BAD_REQUEST, () -> loanService.create(alumno, request(LocalDate.now().minusDays(1), LocalDate.now())));
    }

    @Test
    void rechazaDevolucionAntesDelInicio() {
        assertStatus(HttpStatus.BAD_REQUEST, () -> loanService.create(alumno, request(LocalDate.now().plusDays(3), LocalDate.now().plusDays(1))));
    }

    @Test
    void rechazaPrestamosDeMasDeCatorceDias() {
        assertStatus(HttpStatus.BAD_REQUEST, () -> loanService.create(alumno, request(LocalDate.now(), LocalDate.now().plusDays(15))));
    }

    @Test
    void rechazaEquipoNoDisponible() {
        equipment.setStatus(EquipmentStatus.MANTENIMIENTO);
        assertStatus(HttpStatus.CONFLICT, () -> loanService.create(alumno, request(LocalDate.now(), LocalDate.now().plusDays(1))));
    }

    @Test
    void rechazaSolicitudDuplicada() {
        when(loanRepository.existsByUserAndEquipmentAndStatusIn(any(), any(), any())).thenReturn(true);
        assertStatus(HttpStatus.CONFLICT, () -> loanService.create(alumno, request(LocalDate.now(), LocalDate.now().plusDays(1))));
    }

    @Test
    void aprobarMarcaElEquipoComoPrestadoYGuardaQuienAprobo() {
        Loan loan = pending();
        loanService.approve(5L, encargado);
        assertEquals(LoanStatus.APROBADO, loan.getStatus());
        assertEquals(EquipmentStatus.PRESTADO, equipment.getStatus());
        assertEquals(encargado, loan.getHandledBy());
        assertNotNull(loan.getHandledAt());
    }

    @Test
    void devolverLiberaElEquipo() {
        Loan loan = pending();
        loanService.approve(5L, encargado);
        loanService.markReturned(5L, encargado);
        assertEquals(LoanStatus.DEVUELTO, loan.getStatus());
        assertEquals(EquipmentStatus.DISPONIBLE, equipment.getStatus());
        assertEquals(encargado, loan.getReturnedTo());
    }

    @Test
    void noSePuedeDevolverUnaSolicitudPendiente() {
        pending();
        assertStatus(HttpStatus.CONFLICT, () -> loanService.markReturned(5L, encargado));
    }

    @Test
    void rechazarGuardaElComentario() {
        Loan loan = pending();
        loanService.reject(5L, "  Sin disponibilidad  ", encargado);
        assertEquals(LoanStatus.RECHAZADO, loan.getStatus());
        assertEquals("Sin disponibilidad", loan.getNotes());
    }

    @Test
    void unAlumnoNoPuedeCancelarSolicitudesAjenas() {
        pending();
        assertStatus(HttpStatus.FORBIDDEN, () -> loanService.cancel(5L, user(99L, Role.ALUMNO)));
    }

    @Test
    void elAlumnoCancelaSuSolicitudPendiente() {
        Loan loan = pending();
        loanService.cancel(5L, alumno);
        assertEquals(LoanStatus.CANCELADO, loan.getStatus());
    }

    private Loan pending() {
        Loan loan = new Loan();
        loan.setUser(alumno);
        loan.setEquipment(equipment);
        loan.setStartDate(LocalDate.now());
        loan.setDueDate(LocalDate.now().plusDays(2));
        loan.setReason("Práctica");
        when(loanRepository.findById(5L)).thenReturn(Optional.of(loan));
        return loan;
    }

    private LoanRequest request(LocalDate start, LocalDate due) {
        return new LoanRequest(10L, start, due, "Práctica de laboratorio");
    }

    private User user(Long id, Role role) {
        User user = mock(User.class);
        when(user.getId()).thenReturn(id);
        when(user.getRole()).thenReturn(role);
        return user;
    }

    private void assertStatus(HttpStatus expected, Runnable action) {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class, action::run);
        assertEquals(expected, ex.getStatusCode());
    }
}
