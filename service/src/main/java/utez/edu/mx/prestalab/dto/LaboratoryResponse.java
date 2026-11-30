package utez.edu.mx.prestalab.dto;

import utez.edu.mx.prestalab.model.Laboratory;

public record LaboratoryResponse(Long id, String name, String location, String description, long equipmentCount) {
    public static LaboratoryResponse from(Laboratory lab, long equipmentCount) {
        return new LaboratoryResponse(lab.getId(), lab.getName(), lab.getLocation(), lab.getDescription(), equipmentCount);
    }
}
