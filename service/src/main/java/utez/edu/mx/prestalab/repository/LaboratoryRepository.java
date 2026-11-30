package utez.edu.mx.prestalab.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import utez.edu.mx.prestalab.model.Laboratory;

import java.util.List;
import java.util.Optional;

public interface LaboratoryRepository extends JpaRepository<Laboratory, Long> {
    List<Laboratory> findAllByOrderByNameAsc();
    boolean existsByNameIgnoreCase(String name);
    Optional<Laboratory> findByNameIgnoreCase(String name);
}
