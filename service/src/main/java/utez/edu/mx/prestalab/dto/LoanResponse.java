package utez.edu.mx.prestalab.dto;

import utez.edu.mx.prestalab.model.Category;
import utez.edu.mx.prestalab.model.Loan;
import utez.edu.mx.prestalab.model.LoanStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record LoanResponse(
        Long id,
        Long equipmentId,
        String equipmentName,
        Category equipmentCategory,
        String equipmentSerial,
        String laboratoryName,
        Long userId,
        String userName,
        String userEmail,
        LocalDate startDate,
        LocalDate dueDate,
        String reason,
        LoanStatus status,
        boolean overdue,
        String notes,
        LocalDateTime createdAt,
        LocalDateTime returnedAt,
        String handledByName,
        LocalDateTime handledAt,
        String returnedToName) {

    public static LoanResponse from(Loan loan) {
        boolean overdue = loan.getStatus() == LoanStatus.APROBADO && loan.getDueDate().isBefore(LocalDate.now());
        return new LoanResponse(
                loan.getId(),
                loan.getEquipment().getId(),
                loan.getEquipment().getName(),
                loan.getEquipment().getCategory(),
                loan.getEquipment().getSerial(),
                loan.getEquipment().getLaboratory() == null ? null : loan.getEquipment().getLaboratory().getName(),
                loan.getUser().getId(),
                loan.getUser().getName(),
                loan.getUser().getEmail(),
                loan.getStartDate(),
                loan.getDueDate(),
                loan.getReason(),
                loan.getStatus(),
                overdue,
                loan.getNotes(),
                loan.getCreatedAt(),
                loan.getReturnedAt(),
                loan.getHandledBy() == null ? null : loan.getHandledBy().getName(),
                loan.getHandledAt(),
                loan.getReturnedTo() == null ? null : loan.getReturnedTo().getName());
    }
}
