package utez.edu.mx.prestalab.dto;

import utez.edu.mx.prestalab.model.Role;

public record UserUpdateRequest(Role role, Boolean active) {
}
