package utez.edu.mx.prestalab.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import utez.edu.mx.prestalab.dto.LaboratoryRequest;
import utez.edu.mx.prestalab.dto.LaboratoryResponse;
import utez.edu.mx.prestalab.model.Laboratory;
import utez.edu.mx.prestalab.repository.EquipmentRepository;
import utez.edu.mx.prestalab.repository.LaboratoryRepository;

import java.util.List;

@RestController
@RequestMapping("/laboratories")
public class LaboratoryController {

    private final LaboratoryRepository laboratoryRepository;
    private final EquipmentRepository equipmentRepository;

    public LaboratoryController(LaboratoryRepository laboratoryRepository, EquipmentRepository equipmentRepository) {
        this.laboratoryRepository = laboratoryRepository;
        this.equipmentRepository = equipmentRepository;
    }

    @GetMapping
    public List<LaboratoryResponse> findAll() {
        return laboratoryRepository.findAllByOrderByNameAsc().stream().map(this::toResponse).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public LaboratoryResponse create(@Valid @RequestBody LaboratoryRequest request) {
        if (laboratoryRepository.existsByNameIgnoreCase(request.name().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un laboratorio con ese nombre");
        }
        Laboratory lab = new Laboratory();
        apply(lab, request);
        return toResponse(laboratoryRepository.save(lab));
    }

    @PutMapping("/{id}")
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public LaboratoryResponse update(@PathVariable Long id, @Valid @RequestBody LaboratoryRequest request) {
        Laboratory lab = find(id);
        laboratoryRepository.findByNameIgnoreCase(request.name().trim())
                .filter(other -> !other.getId().equals(id))
                .ifPresent(other -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un laboratorio con ese nombre");
                });
        apply(lab, request);
        return toResponse(lab);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable Long id) {
        Laboratory lab = find(id);
        if (equipmentRepository.countByLaboratory(lab) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El laboratorio tiene equipos asignados, muévelos primero");
        }
        laboratoryRepository.delete(lab);
    }

    private Laboratory find(Long id) {
        return laboratoryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "El laboratorio no existe"));
    }

    private void apply(Laboratory lab, LaboratoryRequest request) {
        lab.setName(request.name().trim());
        lab.setLocation(request.location().trim());
        lab.setDescription(request.description() == null || request.description().isBlank() ? null : request.description().trim());
    }

    private LaboratoryResponse toResponse(Laboratory lab) {
        return LaboratoryResponse.from(lab, equipmentRepository.countByLaboratory(lab));
    }
}
