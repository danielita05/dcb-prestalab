package utez.edu.mx.prestalab.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import utez.edu.mx.prestalab.dto.StatsResponse;
import utez.edu.mx.prestalab.model.EquipmentStatus;
import utez.edu.mx.prestalab.model.LoanStatus;
import utez.edu.mx.prestalab.repository.EquipmentRepository;
import utez.edu.mx.prestalab.repository.LoanRepository;
import utez.edu.mx.prestalab.repository.UserRepository;

import java.time.LocalDate;

@RestController
public class StatsController {

    private final EquipmentRepository equipmentRepository;
    private final LoanRepository loanRepository;
    private final UserRepository userRepository;

    public StatsController(EquipmentRepository equipmentRepository, LoanRepository loanRepository, UserRepository userRepository) {
        this.equipmentRepository = equipmentRepository;
        this.loanRepository = loanRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('ADMIN', 'ENCARGADO')")
    public StatsResponse stats() {
        return new StatsResponse(
                equipmentRepository.count(),
                equipmentRepository.countByStatus(EquipmentStatus.DISPONIBLE),
                equipmentRepository.countByStatus(EquipmentStatus.PRESTADO),
                equipmentRepository.countByStatus(EquipmentStatus.MANTENIMIENTO),
                loanRepository.countByStatus(LoanStatus.PENDIENTE),
                loanRepository.countByStatus(LoanStatus.APROBADO),
                loanRepository.countByStatusAndDueDateBefore(LoanStatus.APROBADO, LocalDate.now()),
                userRepository.count());
    }
}
