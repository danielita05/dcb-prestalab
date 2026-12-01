package utez.edu.mx.prestalab.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record ChangePasswordRequest(
        @NotBlank(message = "Escribe tu contraseña actual") String currentPassword,
        @NotBlank(message = "La nueva contraseña es obligatoria") @Pattern(regexp = PasswordRules.REGEX, message = PasswordRules.MESSAGE) String newPassword) {
}
