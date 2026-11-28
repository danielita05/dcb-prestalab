package utez.edu.mx.prestalab.dto;

import jakarta.validation.constraints.Size;

public record RejectRequest(@Size(max = 300, message = "El comentario es demasiado largo") String notes) {
}
