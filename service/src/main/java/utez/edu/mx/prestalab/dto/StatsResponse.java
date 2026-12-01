package utez.edu.mx.prestalab.dto;

public record StatsResponse(
        long totalEquipment,
        long available,
        long borrowed,
        long maintenance,
        long pendingLoans,
        long activeLoans,
        long overdueLoans,
        long totalUsers) {
}
