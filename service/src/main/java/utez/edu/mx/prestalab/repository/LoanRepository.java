package utez.edu.mx.prestalab.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import utez.edu.mx.prestalab.model.Equipment;
import utez.edu.mx.prestalab.model.Loan;
import utez.edu.mx.prestalab.model.LoanStatus;
import utez.edu.mx.prestalab.model.User;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface LoanRepository extends JpaRepository<Loan, Long> {
    List<Loan> findAllByOrderByCreatedAtDesc();
    List<Loan> findByUserOrderByCreatedAtDesc(User user);
    boolean existsByUserAndEquipmentAndStatusIn(User user, Equipment equipment, Collection<LoanStatus> statuses);
    boolean existsByEquipment(Equipment equipment);
    boolean existsByUser(User user);
    long countByStatus(LoanStatus status);
    long countByStatusAndDueDateBefore(LoanStatus status, LocalDate date);
}
