package utez.edu.mx.prestalab.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LaboratoryRequest(
        @NotBlank(message = "El nombre es obligatorio") @Size(max = 80, message = "El nombre es demasiado largo") String name,
        @NotBlank(message = "La ubicación es obligatoria") @Size(max = 120, message = "La ubicación es demasiado larga") String location,
        @Size(max = 300, message = "La descripción es demasiado larga") String description) {
}
