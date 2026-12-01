package utez.edu.mx.prestalab.dto;

public final class PasswordRules {
    public static final String REGEX = "^(?=.*[A-Za-z])(?=.*\\d).{8,64}$";
    public static final String MESSAGE = "La contraseña debe tener de 8 a 64 caracteres, con al menos una letra y un número";

    private PasswordRules() {
    }
}
