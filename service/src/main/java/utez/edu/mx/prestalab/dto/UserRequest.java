package utez.edu.mx.prestalab.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import utez.edu.mx.prestalab.model.Role;

public record UserRequest(
        @NotBlank(message = "El nombre es obligatorio") String name,
        @NotBlank(message = "El correo es obligatorio") @Email(message = "El correo no es válido") String email,
        @NotBlank(message = "La contraseña es obligatoria") @Size(min = 8, message = "La contraseña debe tener al menos 8 caracteres") String password,
        @NotNull(message = "El rol es obligatorio") Role role) {
}
