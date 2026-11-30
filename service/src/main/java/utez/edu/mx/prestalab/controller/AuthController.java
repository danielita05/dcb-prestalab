package utez.edu.mx.prestalab.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import utez.edu.mx.prestalab.dto.AuthResponse;
import utez.edu.mx.prestalab.dto.ChangePasswordRequest;
import utez.edu.mx.prestalab.dto.LoginRequest;
import utez.edu.mx.prestalab.dto.ProfileRequest;
import utez.edu.mx.prestalab.dto.UserResponse;
import utez.edu.mx.prestalab.model.User;
import utez.edu.mx.prestalab.repository.UserRepository;
import utez.edu.mx.prestalab.security.JwtService;

import java.util.Map;

@RestController
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/auth/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        User user = userRepository.findByEmail(request.email().trim().toLowerCase())
                .filter(u -> passwordEncoder.matches(request.password(), u.getPassword()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos"));
        if (!user.isActive()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tu cuenta está desactivada, contacta al administrador");
        }
        return new AuthResponse(jwtService.generate(user), UserResponse.from(user));
    }

    @GetMapping("/auth/me")
    public UserResponse me(@AuthenticationPrincipal User user) {
        return UserResponse.from(user);
    }

    @PutMapping("/auth/me")
    @Transactional
    public UserResponse updateProfile(@Valid @RequestBody ProfileRequest request, @AuthenticationPrincipal User me) {
        User user = userRepository.findById(me.getId()).orElseThrow();
        user.setName(request.name().trim());
        return UserResponse.from(user);
    }

    @PatchMapping("/auth/password")
    @Transactional
    public Map<String, String> changePassword(@Valid @RequestBody ChangePasswordRequest request, @AuthenticationPrincipal User me) {
        User user = userRepository.findById(me.getId()).orElseThrow();
        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tu contraseña actual no es correcta");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La nueva contraseña debe ser distinta a la actual");
        }
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        return Map.of("message", "Contraseña actualizada");
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "ok");
    }
}
