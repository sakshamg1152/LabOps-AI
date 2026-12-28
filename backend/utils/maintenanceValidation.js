export const maintenanceTypes = [
    "corrective",
    "preventive"
];

export const maintenancePriorities = [
    "low",
    "medium",
    "high",
    "critical"
];

export const maintenanceStatuses = [
    "pending_assignment",
    "assigned",
    "in_progress",
    "blocked",
    "awaiting_review",
    "completed",
    "cancelled"
];

export const maintenanceOutcomes = [
    "repaired",
    "partially_repaired",
    "unrepairable",
    "no_fault_found"
];

export const activeMaintenanceStatuses =
    maintenanceStatuses.filter(
        status =>
            status !== "completed" &&
            status !== "cancelled"
    );