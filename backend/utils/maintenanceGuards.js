import MaintenanceTask from "../models/maintenanceTask.model.js";

import ApiError from "./ApiError.js";

import {
    activeMaintenanceStatuses
} from "./maintenanceValidation.js";

export const ensureNoActiveMaintenance = async (
    collegeId,
    equipmentId,
    session = null
) => {

    const activeTask = await MaintenanceTask.exists({
        collegeId,
        equipmentId,
        status: {
            $in: activeMaintenanceStatuses
        }
    }).session(session);

    if (activeTask) {
        throw new ApiError(
            409,
            "Equipment has an active maintenance task"
        );
    }
};

export const ensureFaultNotLinkedToMaintenance = async (
    collegeId,
    faultReportId,
    session = null
) => {

    const activeTask = await MaintenanceTask.exists({
        collegeId,
        faultReportIds: faultReportId,
        status: {
            $in: activeMaintenanceStatuses
        }
    }).session(session);

    if (activeTask) {
        throw new ApiError(
            409,
            "Fault report is linked to an active maintenance task"
        );
    }
};

export const ensureTechnicianHasNoActiveMaintenance = async (
    collegeId,
    technicianId,
    session = null
) => {

    const activeTask = await MaintenanceTask.exists({
        collegeId,
        assignedTechnician: technicianId,
        status: {
            $in: activeMaintenanceStatuses
        }
    }).session(session);

    if (activeTask) {
        throw new ApiError(
            409,
            "Technician has active maintenance tasks. Complete, reassign or cancel them before suspension."
        );
    }
};


export const ensureLaboratoryHasNoActiveMaintenance = async (
    collegeId,
    laboratoryId,
    session = null
) => {

    const activeTask = await MaintenanceTask.exists({
        collegeId,
        laboratoryId,
        status: {
            $in: activeMaintenanceStatuses
        }
    }).session(session);

    if (activeTask) {
        throw new ApiError(
            409,
            "Laboratory has active maintenance tasks"
        );
    }
};