package utez.edu.mx.prestalab.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import utez.edu.mx.prestalab.model.Category;
import utez.edu.mx.prestalab.model.EquipmentStatus;

public record EquipmentRequest(
        @NotBlank(message = "El nombre es obligatorio") String name,
        @NotNull(message = "La categoría es obligatoria") Category category,
        @NotBlank(message = "El número de serie es obligatorio") String serial,
        @Size(max = 500, message = "La descripción es demasiado larga") String description,
        EquipmentStatus status,
        Long laboratoryId) {
}
