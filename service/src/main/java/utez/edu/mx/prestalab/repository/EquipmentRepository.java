package utez.edu.mx.prestalab.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import utez.edu.mx.prestalab.model.Equipment;
import utez.edu.mx.prestalab.model.EquipmentStatus;
import utez.edu.mx.prestalab.model.Laboratory;

import java.util.List;

public interface EquipmentRepository extends JpaRepository<Equipment, Long> {
    List<Equipment> findAllByOrderByNameAsc();
    long countByStatus(EquipmentStatus status);
    long countByLaboratory(Laboratory laboratory);
    boolean existsBySerial(String serial);
}
