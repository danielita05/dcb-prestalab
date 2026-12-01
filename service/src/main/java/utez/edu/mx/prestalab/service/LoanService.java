package utez.edu.mx.prestalab.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import utez.edu.mx.prestalab.dto.LoanRequest;
import utez.edu.mx.prestalab.model.*;
import utez.edu.mx.prestalab.repository.EquipmentRepository;
import utez.edu.mx.prestalab.repository.LoanRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class LoanService {

    private static final int MAX_DAYS = 14;

    private final LoanRepository loanRepository;
    private final EquipmentRepository equipmentRepository;

    public LoanService(LoanRepository loanRepository, EquipmentRepository equipmentRepository) {
        this.loanRepository = loanRepository;
        this.equipmentRepository = equipmentRepository;
    }

    @Transactional
    public Loan create(User user, LoanRequest request) {
        Equipment equipment = equipmentRepository.findById(request.equipmentId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "El equipo no existe"));
        if (equipment.getStatus() != EquipmentStatus.DISPONIBLE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El equipo no está disponible");
        }
        if (request.startDate().isBefore(LocalDate.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La fecha de inicio no puede ser en el pasado");
        }
        if (request.dueDate().isBefore(request.startDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La devolución debe ser después del inicio");
        }
        if (ChronoUnit.DAYS.between(request.startDate(), request.dueDate()) > MAX_DAYS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El préstamo no puede durar más de " + MAX_DAYS + " días");
        }
        if (loanRepository.existsByUserAndEquipmentAndStatusIn(user, equipment, List.of(LoanStatus.PENDIENTE, LoanStatus.APROBADO))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya tienes una solicitud activa para este equipo");
        }
        Loan loan = new Loan();
        loan.setUser(user);
        loan.setEquipment(equipment);
        loan.setStartDate(request.startDate());
        loan.setDueDate(request.dueDate());
        loan.setReason(request.reason().trim());
        return loanRepository.save(loan);
    }

    @Transactional
    public Loan approve(Long id, User actor) {
        Loan loan = find(id);
        requireStatus(loan, LoanStatus.PENDIENTE);
        if (loan.getEquipment().getStatus() != EquipmentStatus.DISPONIBLE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El equipo ya no está disponible");
        }
        loan.setStatus(LoanStatus.APROBADO);
        loan.setHandledBy(actor);
        loan.setHandledAt(LocalDateTime.now());
        loan.getEquipment().setStatus(EquipmentStatus.PRESTADO);
        return loan;
    }

    @Transactional
    public Loan reject(Long id, String notes, User actor) {
        Loan loan = find(id);
        requireStatus(loan, LoanStatus.PENDIENTE);
        loan.setStatus(LoanStatus.RECHAZADO);
        loan.setHandledBy(actor);
        loan.setHandledAt(LocalDateTime.now());
        loan.setNotes(notes == null || notes.isBlank() ? null : notes.trim());
        return loan;
    }

    @Transactional
    public Loan markReturned(Long id, User actor) {
        Loan loan = find(id);
        requireStatus(loan, LoanStatus.APROBADO);
        loan.setStatus(LoanStatus.DEVUELTO);
        loan.setReturnedAt(LocalDateTime.now());
        loan.setReturnedTo(actor);
        loan.getEquipment().setStatus(EquipmentStatus.DISPONIBLE);
        return loan;
    }

    @Transactional
    public Loan cancel(Long id, User user) {
        Loan loan = find(id);
        if (!loan.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Solo puedes cancelar tus propias solicitudes");
        }
        requireStatus(loan, LoanStatus.PENDIENTE);
        loan.setStatus(LoanStatus.CANCELADO);
        return loan;
    }

    private Loan find(Long id) {
        return loanRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "La solicitud no existe"));
    }

    private void requireStatus(Loan loan, LoanStatus expected) {
        if (loan.getStatus() != expected) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La solicitud ya no está " + expected.name().toLowerCase());
        }
    }
}
