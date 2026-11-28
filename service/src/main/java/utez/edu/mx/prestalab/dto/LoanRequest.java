package utez.edu.mx.prestalab.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record LoanRequest(
        @NotNull(message = "El equipo es obligatorio") Long equipmentId,
        @NotNull(message = "La fecha de inicio es obligatoria") LocalDate startDate,
        @NotNull(message = "La fecha de devolución es obligatoria") LocalDate dueDate,
        @NotBlank(message = "El motivo es obligatorio") @Size(max = 300, message = "El motivo es demasiado largo") String reason) {
}
