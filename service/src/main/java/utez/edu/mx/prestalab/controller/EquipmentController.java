package utez.edu.mx.prestalab.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import utez.edu.mx.prestalab.dto.EquipmentRequest;
import utez.edu.mx.prestalab.model.Equipment;
import utez.edu.mx.prestalab.model.EquipmentStatus;
import utez.edu.mx.prestalab.repository.EquipmentRepository;
import utez.edu.mx.prestalab.repository.LaboratoryRepository;
import utez.edu.mx.prestalab.repository.LoanRepository;

import java.util.List;

@RestController
@RequestMapping("/equipment")
public class EquipmentController {

    private final EquipmentRepository equipmentRepository;
    private final LoanRepository loanRepository;
    private final LaboratoryRepository laboratoryRepository;

    public EquipmentController(EquipmentRepository equipmentRepository, LoanRepository loanRepository, LaboratoryRepository laboratoryRepository) {
        this.equipmentRepository = equipmentRepository;
        this.loanRepository = loanRepository;
        this.laboratoryRepository = laboratoryRepository;
    }

    @GetMapping
    public List<Equipment> findAll() {
        return equipmentRepository.findAllByOrderByNameAsc();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public Equipment create(@Valid @RequestBody EquipmentRequest request) {
        if (equipmentRepository.existsBySerial(request.serial().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un equipo con ese número de serie");
        }
        Equipment equipment = new Equipment();
        apply(equipment, request);
        return equipmentRepository.save(equipment);
    }

    @PutMapping("/{id}")
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public Equipment update(@PathVariable Long id, @Valid @RequestBody EquipmentRequest request) {
        Equipment equipment = find(id);
        String serial = request.serial().trim();
        if (!serial.equals(equipment.getSerial()) && equipmentRepository.existsBySerial(serial)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un equipo con ese número de serie");
        }
        if (equipment.getStatus() == EquipmentStatus.PRESTADO && request.status() != null && request.status() != EquipmentStatus.PRESTADO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El equipo está prestado, marca primero la devolución");
        }
        apply(equipment, request);
        return equipment;
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable Long id) {
        Equipment equipment = find(id);
        if (loanRepository.existsByEquipment(equipment)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El equipo tiene préstamos registrados, mejor cámbialo a mantenimiento");
        }
        equipmentRepository.delete(equipment);
    }

    private Equipment find(Long id) {
        return equipmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "El equipo no existe"));
    }

    private void apply(Equipment equipment, EquipmentRequest request) {
        equipment.setName(request.name().trim());
        equipment.setCategory(request.category());
        equipment.setSerial(request.serial().trim());
        equipment.setDescription(request.description() == null ? null : request.description().trim());
        if (request.status() != null && request.status() != EquipmentStatus.PRESTADO) {
            equipment.setStatus(request.status());
        }
        equipment.setLaboratory(request.laboratoryId() == null ? null : laboratoryRepository.findById(request.laboratoryId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "El laboratorio no existe")));
    }
}
