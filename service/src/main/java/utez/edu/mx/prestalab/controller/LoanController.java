package utez.edu.mx.prestalab.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import utez.edu.mx.prestalab.dto.LoanRequest;
import utez.edu.mx.prestalab.dto.LoanResponse;
import utez.edu.mx.prestalab.dto.RejectRequest;
import utez.edu.mx.prestalab.model.User;
import utez.edu.mx.prestalab.repository.LoanRepository;
import utez.edu.mx.prestalab.service.LoanService;

import java.util.List;

@RestController
@RequestMapping("/loans")
public class LoanController {

    private final LoanRepository loanRepository;
    private final LoanService loanService;

    public LoanController(LoanRepository loanRepository, LoanService loanService) {
        this.loanRepository = loanRepository;
        this.loanService = loanService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ENCARGADO')")
    public List<LoanResponse> findAll() {
        return loanRepository.findAllByOrderByCreatedAtDesc().stream().map(LoanResponse::from).toList();
    }

    @GetMapping("/mine")
    public List<LoanResponse> mine(@AuthenticationPrincipal User user) {
        return loanRepository.findByUserOrderByCreatedAtDesc(user).stream().map(LoanResponse::from).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ALUMNO')")
    public LoanResponse create(@Valid @RequestBody LoanRequest request, @AuthenticationPrincipal User user) {
        return LoanResponse.from(loanService.create(user, request));
    }

    @PatchMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('ADMIN', 'ENCARGADO')")
    public LoanResponse approve(@PathVariable Long id, @AuthenticationPrincipal User user) {
        return LoanResponse.from(loanService.approve(id, user));
    }

    @PatchMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('ADMIN', 'ENCARGADO')")
    public LoanResponse reject(@PathVariable Long id, @Valid @RequestBody(required = false) RejectRequest request,
                               @AuthenticationPrincipal User user) {
        return LoanResponse.from(loanService.reject(id, request == null ? null : request.notes(), user));
    }

    @PatchMapping("/{id}/return")
    @PreAuthorize("hasAnyRole('ADMIN', 'ENCARGADO')")
    public LoanResponse markReturned(@PathVariable Long id, @AuthenticationPrincipal User user) {
        return LoanResponse.from(loanService.markReturned(id, user));
    }

    @PatchMapping("/{id}/cancel")
    @PreAuthorize("hasRole('ALUMNO')")
    public LoanResponse cancel(@PathVariable Long id, @AuthenticationPrincipal User user) {
        return LoanResponse.from(loanService.cancel(id, user));
    }
}
