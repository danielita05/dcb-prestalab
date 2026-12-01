package utez.edu.mx.prestalab.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import utez.edu.mx.prestalab.dto.PasswordResetRequest;
import utez.edu.mx.prestalab.dto.UserEditRequest;
import utez.edu.mx.prestalab.dto.UserRequest;
import utez.edu.mx.prestalab.dto.UserResponse;
import utez.edu.mx.prestalab.dto.UserUpdateRequest;
import utez.edu.mx.prestalab.model.User;
import utez.edu.mx.prestalab.repository.LoanRepository;
import utez.edu.mx.prestalab.repository.UserRepository;

import java.util.List;

@RestController
@RequestMapping("/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final UserRepository userRepository;
    private final LoanRepository loanRepository;
    private final PasswordEncoder passwordEncoder;

    public UserController(UserRepository userRepository, LoanRepository loanRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.loanRepository = loanRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping
    public List<UserResponse> findAll() {
        return userRepository.findAllByOrderByNameAsc().stream().map(UserResponse::from).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse create(@Valid @RequestBody UserRequest request) {
        String email = normalize(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un usuario con ese correo");
        }
        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole(request.role());
        return UserResponse.from(userRepository.save(user));
    }

    @PutMapping("/{id}")
    @Transactional
    public UserResponse edit(@PathVariable Long id, @Valid @RequestBody UserEditRequest request, @AuthenticationPrincipal User me) {
        User user = findOther(id, me);
        String email = normalize(request.email());
        if (!email.equals(user.getEmail()) && userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un usuario con ese correo");
        }
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setRole(request.role());
        return UserResponse.from(user);
    }

    @PatchMapping("/{id}")
    @Transactional
    public UserResponse update(@PathVariable Long id, @RequestBody UserUpdateRequest request, @AuthenticationPrincipal User me) {
        User user = findOther(id, me);
        if (request.role() != null) {
            user.setRole(request.role());
        }
        if (request.active() != null) {
            user.setActive(request.active());
        }
        return UserResponse.from(user);
    }

    @PatchMapping("/{id}/password")
    @Transactional
    public UserResponse resetPassword(@PathVariable Long id, @Valid @RequestBody PasswordResetRequest request, @AuthenticationPrincipal User me) {
        User user = findOther(id, me);
        user.setPassword(passwordEncoder.encode(request.password()));
        return UserResponse.from(user);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @AuthenticationPrincipal User me) {
        User user = findOther(id, me);
        if (loanRepository.existsByUser(user)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El usuario tiene préstamos registrados, mejor desactívalo");
        }
        userRepository.delete(user);
    }

    private User findOther(Long id, User me) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "El usuario no existe"));
        if (user.getId().equals(me.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tu propia cuenta se edita desde Mi perfil");
        }
        return user;
    }

    private String normalize(String email) {
        return email.trim().toLowerCase();
    }
}
