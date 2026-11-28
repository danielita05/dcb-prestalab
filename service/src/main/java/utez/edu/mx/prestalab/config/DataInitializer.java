package utez.edu.mx.prestalab.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.security.crypto.password.PasswordEncoder;
import utez.edu.mx.prestalab.model.*;
import utez.edu.mx.prestalab.repository.EquipmentRepository;
import utez.edu.mx.prestalab.repository.UserRepository;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final EquipmentRepository equipmentRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;
    private final boolean seedDemo;

    public DataInitializer(UserRepository userRepository, EquipmentRepository equipmentRepository, PasswordEncoder passwordEncoder,
                           @Value("${app.admin.email}") String adminEmail,
                           @Value("${app.admin.password}") String adminPassword,
                           @Value("${app.seed-demo}") boolean seedDemo) {
        this.userRepository = userRepository;
        this.equipmentRepository = equipmentRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.seedDemo = seedDemo;
    }

    @Override
    public void run(String... args) {
        createUser("Administrador", adminEmail, adminPassword, Role.ADMIN);
        if (!seedDemo) {
            return;
        }
        createUser("Laura Encargada", "encargado@prestalab.mx", "Encargado123!", Role.ENCARGADO);
        createUser("Carlos Alumno", "alumno@prestalab.mx", "Alumno123!", Role.ALUMNO);
        if (equipmentRepository.count() == 0) {
            createEquipment("Laptop Dell Latitude 5440", Category.LAPTOP, "LAP-001", "Intel i5, 16 GB RAM, ideal para programación");
            createEquipment("Laptop Lenovo ThinkPad E14", Category.LAPTOP, "LAP-002", "AMD Ryzen 5, 8 GB RAM");
            createEquipment("Proyector Epson PowerLite", Category.PROYECTOR, "PRO-001", "Incluye cable HDMI y control remoto");
            createEquipment("Microscopio Compuesto Zeiss", Category.MICROSCOPIO, "MIC-001", "Aumento 40x a 1000x");
            createEquipment("Cámara Canon EOS Rebel T7", Category.CAMARA, "CAM-001", "Con lente 18-55 mm y tarjeta SD de 64 GB");
            createEquipment("iPad 10ª generación", Category.TABLETA, "TAB-001", "64 GB, con funda y Apple Pencil");
            createEquipment("Kit Arduino Uno", Category.OTRO, "ARD-001", "Placa, protoboard, sensores y cables");
        }
    }

    private void createUser(String name, String email, String password, Role role) {
        if (email == null || email.isBlank() || userRepository.existsByEmail(email)) {
            return;
        }
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setRole(role);
        userRepository.save(user);
    }

    private void createEquipment(String name, Category category, String serial, String description) {
        Equipment equipment = new Equipment();
        equipment.setName(name);
        equipment.setCategory(category);
        equipment.setSerial(serial);
        equipment.setDescription(description);
        equipmentRepository.save(equipment);
    }
}
