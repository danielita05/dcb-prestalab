package utez.edu.mx.prestalab.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProfileRequest(
        @NotBlank(message = "El nombre es obligatorio") @Size(max = 80, message = "El nombre es demasiado largo") String name) {
}
