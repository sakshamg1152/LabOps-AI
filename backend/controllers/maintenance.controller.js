import mongoose from "mongoose";

import MaintenanceTask from "../models/maintenanceTask.model.js";
import Equipment from "../models/equipment.model.js";
import Laboratory from "../models/laboratory.model.js";
import FaultReport from "../models/faultReport.model.js";

import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import withTransaction from "../utils/withTransaction.js";
import Membership from "../models/membership.model.js";
import User from "../models/user.model.js";

import {
    validateRequiredFields,
    validateString
} from "../utils/authValidation.js";

import {
    maintenanceTypes,
    maintenancePriorities,
    maintenanceStatuses,
    activeMaintenanceStatuses
} from "../utils/maintenanceValidation.js";

import {
    validateBookingTime
} from "../utils/bookingValidation.js";

const applyMaintenanceFilters = (filter, query) => {

    const {
        status,
        priority,
        maintenanceType,
        laboratoryId,
        equipmentId,
        assignedTechnician
    } = query;


    // Status filter

    if (status !== undefined) {

        if (!maintenanceStatuses.includes(status)) {
            throw new ApiError(
                400,
                "Invalid maintenance status"
            );
        }

        filter.status = status;
    }


    // Priority filter

    if (priority !== undefined) {

        if (!maintenancePriorities.includes(priority)) {
            throw new ApiError(
                400,
                "Invalid maintenance priority"
            );
        }

        filter.priority = priority;
    }


    // Maintenance type filter

    if (maintenanceType !== undefined) {

        if (!maintenanceTypes.includes(maintenanceType)) {
            throw new ApiError(
                400,
                "Invalid maintenance type"
            );
        }

        filter.maintenanceType = maintenanceType;
    }


    // Laboratory filter

    if (laboratoryId !== undefined) {

        if (!mongoose.isObjectIdOrHexString(laboratoryId)) {
            throw new ApiError(400, "Invalid laboratory ID");
        }

        filter.laboratoryId = laboratoryId;
    }


    // Equipment filter

    if (equipmentId !== undefined) {

        if (!mongoose.isObjectIdOrHexString(equipmentId)) {
            throw new ApiError(400, "Invalid equipment ID");
        }

        filter.equipmentId = equipmentId;
    }


    // Technician filter

    if (assignedTechnician !== undefined) {

        if (assignedTechnician === "unassigned") {

            filter.assignedTechnician = null;

        } else {

            if (
                !mongoose.isObjectIdOrHexString(
                    assignedTechnician
                )
            ) {
                throw new ApiError(
                    400,
                    "Invalid technician ID"
                );
            }

            filter.assignedTechnician = assignedTechnician;
        }
    }

    return filter;
};

const getTechnicianTask = async (
    req,
    requiredStatus,
    session
) => {

    const { taskId } = req.params;

    if (!mongoose.isObjectIdOrHexString(taskId)) {
        throw new ApiError(
            400,
            "Invalid maintenance task ID"
        );
    }

    const task = await MaintenanceTask.findOne({
        _id: taskId,
        collegeId: req.college._id,
        assignedTechnician: req.membership._id
    }).session(session);

    if (!task) {
        throw new ApiError(
            404,
            "Maintenance task not found"
        );
    }

    if (task.status !== requiredStatus) {
        throw new ApiError(
            409,
            `Task must have ${requiredStatus} status`
        );
    }

    await validateTechnician(
        req.membership._id,
        req.college._id,
        session
    );

    return task;
};

export const createMaintenanceTask = asyncHandler(
    async (req, res) => {

        // 1. Validate request body

        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            throw new ApiError(400, "Invalid request body");
        }

        validateRequiredFields(req.body, [
            "equipmentId",
            "title",
            "description",
            "maintenanceType"
        ]);

        const {
            equipmentId,
            maintenanceType,
            priority = "medium",
            faultReportIds = [],
            dueDate = null
        } = req.body;

        const title = validateString(
            req.body.title, "Title", 5, 150
        );

        const description = validateString(
            req.body.description,
            "Description",
            10,
            2000
        );


        // 2. Validate equipment and maintenance type

        if (!mongoose.isObjectIdOrHexString(equipmentId)) {
            throw new ApiError(400, "Invalid equipment ID");
        }

        if (!maintenanceTypes.includes(maintenanceType)) {
            throw new ApiError(400, "Invalid maintenance type");
        }

        if (!maintenancePriorities.includes(priority)) {
            throw new ApiError(400, "Invalid maintenance priority");
        }


        // 3. Validate fault report IDs

        if (
            !Array.isArray(faultReportIds) ||
            faultReportIds.length > 50 ||
            !faultReportIds.every(id =>
                mongoose.isObjectIdOrHexString(id)
            )
        ) {
            throw new ApiError(400, "Invalid fault report IDs");
        }

        const normalizedIds = faultReportIds.map(
            id => new mongoose.Types.ObjectId(id).toString()
        );

        const uniqueIds = [...new Set(normalizedIds)];

        if (uniqueIds.length !== faultReportIds.length) {
            throw new ApiError(
                400,
                "Duplicate fault reports are not allowed"
            );
        }

        if (
            maintenanceType === "corrective" &&
            uniqueIds.length === 0
        ) {
            throw new ApiError(
                400,
                "Corrective maintenance requires verified fault reports"
            );
        }

        if (
            maintenanceType === "preventive" &&
            uniqueIds.length > 0
        ) {
            throw new ApiError(
                400,
                "Use corrective maintenance for verified faults"
            );
        }


        // 4. Validate optional due date

        let validatedDueDate = null;

        if (dueDate !== null) {

            validatedDueDate = validateBookingTime(
                dueDate,
                "Due date"
            );

            if (validatedDueDate <= new Date()) {
                throw new ApiError(
                    400,
                    "Due date must be in the future"
                );
            }
        }


        // 5. Create task inside a transaction

        const task = await withTransaction(
            async (session) => {

                const collegeId = req.college._id;

                const equipment = await Equipment.findOne({
                    _id: equipmentId,
                    collegeId
                }).session(session);

                if (!equipment) {
                    throw new ApiError(
                        404,
                        "Equipment not found"
                    );
                }

                if (
                    equipment.status === "retired" ||
                    equipment.status === "under_maintenance"
                ) {
                    throw new ApiError(
                        409,
                        "Equipment is not eligible for a new task"
                    );
                }

                if (!equipment.laboratoryId) {
                    throw new ApiError(
                        409,
                        "Equipment is not allocated to a laboratory"
                    );
                }


                // 6. Validate laboratory

                const laboratory = await Laboratory.findOne({
                    _id: equipment.laboratoryId,
                    collegeId,
                    isActive: true
                }).session(session);
                if (!laboratory) {
                    throw new ApiError(409, "Equipment laboratory is inactive or unavailable");
                }
                laboratory.markModified("isActive");
                await laboratory.save({ session });
                if (!laboratory) {
                    throw new ApiError(
                        409,
                        "Equipment laboratory is inactive or unavailable"
                    );
                }


                // 7. Check existing active maintenance

                const existingTask = await MaintenanceTask.findOne({
                    collegeId,
                    equipmentId: equipment._id,
                    status: {
                        $in: activeMaintenanceStatuses
                    }
                }).session(session);

                if (existingTask) {
                    throw new ApiError(
                        409,
                        "Equipment already has an active maintenance task"
                    );
                }


                // 8. Validate corrective maintenance reports

                if (maintenanceType === "corrective") {

                    const faultReports = await FaultReport.find({
                        _id: { $in: uniqueIds },
                        collegeId,
                        equipmentId: equipment._id,
                        laboratoryId: laboratory._id,
                        status: "verified"
                    }).session(session);

                    if (faultReports.length !== uniqueIds.length) {
                        throw new ApiError(
                            409,
                            "All linked reports must be verified and belong to the selected equipment and laboratory"
                        );
                    }

                } else {

                    if (equipment.status !== "operational") {
                        throw new ApiError(
                            409,
                            "Preventive maintenance requires operational equipment"
                        );
                    }

                    const confirmedFault = await FaultReport.exists({
                        collegeId,
                        equipmentId: equipment._id,
                        status: {
                            $in: ["verified", "in_progress"]
                        }
                    }).session(session);

                    if (confirmedFault) {
                        throw new ApiError(
                            409,
                            "Equipment has unresolved confirmed faults"
                        );
                    }
                }


                // 9. Coordinate equipment updates

                equipment.markModified("status");

                await equipment.save({ session });


                // 10. Create maintenance task

                const maintenanceTask = new MaintenanceTask({
                    collegeId,
                    laboratoryId: laboratory._id,
                    equipmentId: equipment._id,
                    faultReportIds: uniqueIds,
                    title,
                    description,
                    maintenanceType,
                    priority,
                    dueDate: validatedDueDate,
                    createdBy: req.membership._id,
                    status: "pending_assignment"
                });

                await maintenanceTask.save({ session });

                return maintenanceTask;
            }
        );


        return res.status(201).json(
            new ApiResponse(
                201,
                task,
                "Maintenance task created successfully"
            )
        );
    }
);

export const getMaintenanceTasks = asyncHandler(
    async (req, res) => {

        const collegeId = req.college._id;

        const filter = applyMaintenanceFilters(
            { collegeId },
            req.query
        );

        const tasks = await MaintenanceTask.find(filter)

            .populate({
                path: "equipmentId",
                match: { collegeId },
                select: "name assetCode category status condition"
            })

            .populate({
                path: "laboratoryId",
                match: { collegeId },
                select: "name code location"
            })

            .populate({
                path: "assignedTechnician",
                match: { collegeId },
                select: "userId role department",
                populate: {
                    path: "userId",
                    select: "fullName"
                }
            })

            .sort({ createdAt: -1 });

        return res.status(200).json(
            new ApiResponse(
                200,
                tasks,
                "Maintenance tasks fetched successfully"
            )
        );
    }
);

export const getMaintenanceTaskDetails = asyncHandler(
    async (req, res) => {

        const { taskId } = req.params;
        const collegeId = req.college._id;

        if (!mongoose.isObjectIdOrHexString(taskId)) {
            throw new ApiError(
                400,
                "Invalid maintenance task ID"
            );
        }

        const task = await MaintenanceTask.findOne({
            _id: taskId,
            collegeId
        })

            .populate({
                path: "equipmentId",
                match: { collegeId },
                select: `
                    name assetCode category manufacturer
                    modelNumber specifications status
                    condition laboratoryId
                `
            })

            .populate({
                path: "laboratoryId",
                match: { collegeId },
                select: "name code department location"
            })

            .populate({
                path: "faultReportIds",
                match: { collegeId },
                select: `
                    title description category
                    reportedSeverity verifiedSeverity
                    status reviewNotes resolutionNotes
                    createdAt
                `
            })

            .populate({
                path: `
                    createdBy assignedTechnician
                    assignedBy reviewedBy cancelledBy
                `,
                match: { collegeId },
                select: "userId role department",
                populate: {
                    path: "userId",
                    select: "fullName"
                }
            });

        if (!task) {
            throw new ApiError(
                404,
                "Maintenance task not found"
            );
        }

        return res.status(200).json(
            new ApiResponse(
                200,
                task,
                "Maintenance task details fetched successfully"
            )
        );
    }
);

export const getEligibleFaultReports = asyncHandler(
    async (req, res) => {

        const { equipmentId } = req.params;
        const collegeId = req.college._id;

        // 1. Validate equipment ID

        if (!mongoose.isObjectIdOrHexString(equipmentId)) {
            throw new ApiError(
                400,
                "Invalid equipment ID"
            );
        }

        // 2. Retrieve equipment

        const equipment = await Equipment.findOne({
            _id: equipmentId,
            collegeId
        });

        if (!equipment) {
            throw new ApiError(
                404,
                "Equipment not found"
            );
        }

        if (
            equipment.status === "retired" ||
            equipment.status === "under_maintenance" ||
            !equipment.laboratoryId
        ) {
            throw new ApiError(
                409,
                "Equipment is not eligible for maintenance creation"
            );
        }

        // 3. Validate laboratory

        const laboratory = await Laboratory.findOne({
            _id: equipment.laboratoryId,
            collegeId,
            isActive: true
        });

        if (!laboratory) {
            throw new ApiError(
                409,
                "Equipment laboratory is unavailable"
            );
        }

        // 4. Check existing active maintenance

        const existingTask = await MaintenanceTask.exists({
            collegeId,
            equipmentId: equipment._id,
            status: {
                $in: activeMaintenanceStatuses
            }
        });

        if (existingTask) {
            throw new ApiError(
                409,
                "Equipment already has an active maintenance task"
            );
        }

        // 5. Retrieve verified fault reports

        const faultReports = await FaultReport.find({
            collegeId,
            equipmentId: equipment._id,
            laboratoryId: laboratory._id,
            status: "verified"
        })

            .select(`
                title description category
                reportedSeverity verifiedSeverity
                status reviewNotes createdAt
            `)

            .sort({ createdAt: -1 });

        return res.status(200).json(
            new ApiResponse(
                200,
                faultReports,
                "Eligible fault reports fetched successfully"
            )
        );
    }
);

export const getEligibleTechnicians = asyncHandler(
    async (req, res) => {

        const collegeId = req.college._id;

        // 1. Retrieve active technician memberships

        const memberships = await Membership.find({
            collegeId,
            role: "technician",
            status: "active"
        })
            .select("userId role department status")
            .populate({
                path: "userId",
                match: {
                    isActive: true,
                    isEmailVerified: true
                },
                select: "fullName email"
            });

        // 2. Remove ineligible user accounts

        const eligibleTechnicians = memberships.filter(
            membership => membership.userId !== null
        );

        // 3. Extract technician membership IDs

        const technicianIds = eligibleTechnicians.map(
            technician => technician._id
        );

        // 4. Calculate maintenance workload

        const workload = await MaintenanceTask.aggregate([
            {
                $match: {
                    collegeId,
                    assignedTechnician: {
                        $in: technicianIds
                    },
                    status: {
                        $in: activeMaintenanceStatuses
                    }
                }
            },
            {
                $group: {
                    _id: {
                        technicianId: "$assignedTechnician",
                        status: "$status"
                    },
                    count: { $sum: 1 }
                }
            }
        ]);

        // 5. Organize workload by technician

        const workloadMap = new Map();

        for (const item of workload) {

            const technicianId =
                item._id.technicianId.toString();

            if (!workloadMap.has(technicianId)) {
                workloadMap.set(technicianId, {});
            }

            workloadMap.get(technicianId)[item._id.status] =
                item.count;
        }

        // 6. Prepare the final response

        const technicians = eligibleTechnicians.map(
            technician => {

                const counts =
                    workloadMap.get(
                        technician._id.toString()
                    ) || {};

                return {
                    _id: technician._id,

                    fullName: technician.userId.fullName,

                    email: technician.userId.email,

                    department: technician.department,

                    workload: {
                        assigned: counts.assigned || 0,

                        inProgress: counts.in_progress || 0,

                        blocked: counts.blocked || 0,

                        awaitingReview:
                            counts.awaiting_review || 0,

                        totalActive: Object.values(counts)
                            .reduce((sum, count) => sum + count, 0)
                    }
                };
            }
        );

        // 7. Sort by lowest active workload

        technicians.sort(
            (a, b) =>
                a.workload.totalActive -
                b.workload.totalActive ||
                a.fullName.localeCompare(b.fullName)
        );

        return res.status(200).json(
            new ApiResponse(
                200,
                technicians,
                "Eligible technicians fetched successfully"
            )
        );
    }
);


const validateTechnician = async (
    technicianId,
    collegeId,
    session
) => {

    const technician = await Membership.findOne({
        _id: technicianId,
        collegeId,
        role: "technician",
        status: "active"
    }).session(session);

    if (!technician) {
        throw new ApiError(
            409,
            "Technician is not eligible for assignment"
        );
    }

    const user = await User.findById(
        technician.userId
    ).session(session);

    if (!user || !user.isAccountEligible()) {
        throw new ApiError(
            409,
            "Technician account is inactive or unverified"
        );
    }

    technician.markModified("status");

    await technician.save({ session });

    return technician;
};


const updateTechnicianAssignment = async (
    req,
    isReassignment
) => {

    const { taskId } = req.params;

    const technicianId = req.body?.technicianId;

    const collegeId = req.college._id;


    // 1. Validate IDs

    if (!mongoose.isObjectIdOrHexString(taskId)) {
        throw new ApiError(
            400,
            "Invalid maintenance task ID"
        );
    }

    if (!mongoose.isObjectIdOrHexString(technicianId)) {
        throw new ApiError(
            400,
            "Invalid technician membership ID"
        );
    }


    // 2. Start transaction

    return await withTransaction(async (session) => {

        const task = await MaintenanceTask.findOne({
            _id: taskId,
            collegeId
        }).session(session);

        if (!task) {
            throw new ApiError(
                404,
                "Maintenance task not found"
            );
        }


        // 3. Validate task status

        const requiredStatus = isReassignment
            ? "assigned"
            : "pending_assignment";

        if (task.status !== requiredStatus) {
            throw new ApiError(
                409,
                `Task must have ${requiredStatus} status`
            );
        }


        // 4. Prevent assigning the same technician again

        if (
            task.assignedTechnician?.equals(technicianId)
        ) {
            throw new ApiError(
                409,
                "Technician is already assigned to this task"
            );
        }


        // 5. Validate technician eligibility

        const technician = await validateTechnician(
            technicianId,
            collegeId,
            session
        );


        // 6. Validate equipment

        const equipment = await Equipment.findOne({
            _id: task.equipmentId,
            collegeId,
            laboratoryId: task.laboratoryId
        }).session(session);

        if (
            !equipment ||
            equipment.status === "retired" ||
            equipment.status === "under_maintenance"
        ) {
            throw new ApiError(
                409,
                "Equipment is unavailable for assignment"
            );
        }


        // 7. Validate laboratory

        const laboratory = await Laboratory.findOne({
            _id: task.laboratoryId,
            collegeId,
            isActive: true
        }).session(session);

        if (!laboratory) {
            throw new ApiError(
                409,
                "Maintenance laboratory is unavailable"
            );
        }


        // 8. Update maintenance task

        task.assignedTechnician = technician._id;

        task.assignedBy = req.membership._id;

        task.assignedAt = new Date();

        task.status = "assigned";

        await task.save({ session });

        return task;
    });
};


export const assignTechnician = asyncHandler(async (req, res) => {
    const task = await updateTechnicianAssignment(req, false);

    return res.status(200).json(
        new ApiResponse(
            200,
            task,
            "Technician assigned successfully"
        )
    );
});

export const reassignTechnician = asyncHandler(async (req, res) => {
    const task = await updateTechnicianAssignment(req, true);

    return res.status(200).json(
        new ApiResponse(
            200,
            task,
            "Technician reassigned successfully"
        )
    );
});



export const getMyMaintenanceTasks = asyncHandler(
    async (req, res) => {

        const collegeId = req.college._id;

        const membershipId = req.membership._id;

        const filter = {
            collegeId,
            assignedTechnician: membershipId
        };

        const {
            status,
            priority,
            maintenanceType,
            laboratoryId,
            equipmentId
        } = req.query;

        applyMaintenanceFilters(filter, {
            status,
            priority,
            maintenanceType,
            laboratoryId,
            equipmentId
        });

        const tasks = await MaintenanceTask.find(filter)

            .populate({
                path: "equipmentId",
                match: { collegeId },
                select: "name assetCode category status condition"
            })

            .populate({
                path: "laboratoryId",
                match: { collegeId },
                select: "name code location"
            })

            .sort({ createdAt: -1 });

        return res.status(200).json(
            new ApiResponse(
                200,
                tasks,
                "Your maintenance tasks fetched successfully"
            )
        );
    }
);

export const getMyMaintenanceTaskDetails = asyncHandler(
    async (req, res) => {

        const { taskId } = req.params;

        const collegeId = req.college._id;

        const membershipId = req.membership._id;

        if (!mongoose.isObjectIdOrHexString(taskId)) {
            throw new ApiError(
                400,
                "Invalid maintenance task ID"
            );
        }

        const task = await MaintenanceTask.findOne({
            _id: taskId,
            collegeId,
            assignedTechnician: membershipId
        })

            .populate({
                path: "equipmentId",
                match: { collegeId },
                select: `
                    name assetCode category manufacturer
                    modelNumber specifications status
                    condition laboratoryId
                `
            })

            .populate({
                path: "laboratoryId",
                match: { collegeId },
                select: "name code department location"
            })

            .populate({
                path: "faultReportIds",
                match: { collegeId },
                select: `
                    title description category
                    reportedSeverity verifiedSeverity
                    status reviewNotes resolutionNotes
                    createdAt
                `
            })

            .populate({
                path: "createdBy assignedBy reviewedBy",
                match: { collegeId },
                select: "userId role",
                populate: {
                    path: "userId",
                    select: "fullName"
                }
            });

        if (!task) {
            throw new ApiError(
                404,
                "Maintenance task not found"
            );
        }

        return res.status(200).json(
            new ApiResponse(
                200,
                task,
                "Maintenance task details fetched successfully"
            )
        );
    }
);

export const startMaintenanceTask = asyncHandler(
    async (req, res) => {

        const collegeId = req.college._id;

        const result = await withTransaction(
            async (session) => {

                // 1. Retrieve assigned maintenance task

                const task = await getTechnicianTask(
                    req,
                    "assigned",
                    session
                );


                // 2. Retrieve equipment

                const equipment = await Equipment.findOne({
                    _id: task.equipmentId,
                    collegeId,
                    laboratoryId: task.laboratoryId
                }).session(session);

                if (!equipment) {
                    throw new ApiError(
                        409,
                        "Equipment is unavailable"
                    );
                }

                if (
                    equipment.status === "retired" ||
                    equipment.status === "under_maintenance"
                ) {
                    throw new ApiError(
                        409,
                        "Equipment cannot enter maintenance"
                    );
                }


                // 3. Validate laboratory

                const laboratory = await Laboratory.findOne({
                    _id: task.laboratoryId,
                    collegeId,
                    isActive: true
                }).session(session);

                if (!laboratory) {
                    throw new ApiError(
                        409,
                        "Maintenance laboratory is unavailable"
                    );
                }


                // 4. Handle corrective maintenance

                if (task.maintenanceType === "corrective") {

                    const faultReports = await FaultReport.find({
                        _id: {
                            $in: task.faultReportIds
                        },
                        collegeId,
                        equipmentId: equipment._id,
                        laboratoryId: task.laboratoryId,
                        status: "verified"
                    }).session(session);

                    if (
                        faultReports.length !==
                        task.faultReportIds.length
                    ) {
                        throw new ApiError(
                            409,
                            "Linked fault reports are no longer eligible"
                        );
                    }

                    await FaultReport.updateMany(
                        {
                            _id: {
                                $in: task.faultReportIds
                            },
                            collegeId,
                            equipmentId: equipment._id,
                            laboratoryId: task.laboratoryId,
                            status: "verified"
                        },
                        {
                            $set: {
                                status: "in_progress"
                            }
                        },
                        {
                            session,
                            runValidators: true
                        }
                    );
                }


                // 5. Handle preventive maintenance

                if (task.maintenanceType === "preventive") {

                    if (equipment.status !== "operational") {
                        throw new ApiError(
                            409,
                            "Preventive maintenance requires operational equipment"
                        );
                    }

                    const confirmedFault = await FaultReport.exists({
                        collegeId,
                        equipmentId: equipment._id,
                        status: {
                            $in: ["verified", "in_progress"]
                        }
                    }).session(session);

                    if (confirmedFault) {
                        throw new ApiError(
                            409,
                            "Equipment has confirmed faults. Administrator review required"
                        );
                    }
                }


                // 6. Update equipment status

                equipment.status = "under_maintenance";

                await equipment.save({ session });


                // 7. Update maintenance task

                task.status = "in_progress";

                task.startedAt = new Date();

                await task.save({ session });


                return {
                    task,
                    equipment: {
                        _id: equipment._id,
                        name: equipment.name,
                        assetCode: equipment.assetCode,
                        status: equipment.status
                    }
                };
            }
        );

        return res.status(200).json(
            new ApiResponse(
                200,
                result,
                "Maintenance started successfully"
            )
        );
    }
);


export const blockMaintenanceTask = asyncHandler(
    async (req, res) => {

        const blockedReason = validateString(
            req.body?.blockedReason,
            "Blocked reason",
            5,
            1000
        );

        const task = await withTransaction(
            async (session) => {

                const task = await getTechnicianTask(
                    req,
                    "in_progress",
                    session
                );

                task.status = "blocked";

                task.blockedReason = blockedReason;

                await task.save({ session });

                return task;
            }
        );

        return res.status(200).json(
            new ApiResponse(
                200,
                task,
                "Maintenance task blocked successfully"
            )
        );
    }
);


export const resumeMaintenanceTask = asyncHandler(
    async (req, res) => {

        const task = await withTransaction(
            async (session) => {

                const task = await getTechnicianTask(
                    req,
                    "blocked",
                    session
                );

                task.status = "in_progress";

                task.blockedReason = "";

                await task.save({ session });

                return task;
            }
        );

        return res.status(200).json(
            new ApiResponse(
                200,
                task,
                "Maintenance task resumed successfully"
            )
        );
    }
);


export const submitMaintenanceTask = asyncHandler(
    async (req, res) => {

        const collegeId = req.college._id;

        // 1. Validate request body

        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            throw new ApiError(
                400,
                "Invalid request body"
            );
        }

        validateRequiredFields(req.body, [
            "diagnosis",
            "workPerformed",
            "resolutionNotes",
            "outcome"
        ]);


        // 2. Validate submission fields

        const diagnosis = validateString(
            req.body.diagnosis,
            "Diagnosis",
            10,
            3000
        );

        const workPerformed = validateString(
            req.body.workPerformed,
            "Work performed",
            10,
            3000
        );

        const resolutionNotes = validateString(
            req.body.resolutionNotes,
            "Resolution notes",
            10,
            2000
        );

        const { outcome } = req.body;

        if (!maintenanceOutcomes.includes(outcome)) {
            throw new ApiError(
                400,
                "Invalid maintenance outcome"
            );
        }


        // 3. Start transaction

        const task = await withTransaction(
            async (session) => {

                const task = await getTechnicianTask(
                    req,
                    "in_progress",
                    session
                );


                // 4. Validate equipment status

                const equipment = await Equipment.findOne({
                    _id: task.equipmentId,
                    collegeId,
                    laboratoryId: task.laboratoryId
                }).session(session);

                if (
                    !equipment ||
                    equipment.status !== "under_maintenance"
                ) {
                    throw new ApiError(
                        409,
                        "Equipment is not under maintenance"
                    );
                }


                // 5. Validate linked fault reports

                if (task.maintenanceType === "corrective") {

                    const linkedFaultCount =
                        await FaultReport.countDocuments({
                            _id: {
                                $in: task.faultReportIds
                            },
                            collegeId,
                            equipmentId: equipment._id,
                            laboratoryId: task.laboratoryId,
                            status: "in_progress"
                        }).session(session);

                    if (
                        linkedFaultCount !==
                        task.faultReportIds.length
                    ) {
                        throw new ApiError(
                            409,
                            "Linked fault reports are inconsistent"
                        );
                    }
                }


                // 6. Save maintenance report

                task.diagnosis = diagnosis;

                task.workPerformed = workPerformed;

                task.resolutionNotes = resolutionNotes;

                task.outcome = outcome;

                task.submittedAt = new Date();

                task.blockedReason = "";

                task.status = "awaiting_review";

                await task.save({ session });

                return task;
            }
        );


        return res.status(200).json(
            new ApiResponse(
                200,
                task,
                "Maintenance work submitted for review successfully"
            )
        );
    }
);


export const approveMaintenanceTask = asyncHandler(
    async (req, res) => {

        const { taskId } = req.params;

        const collegeId = req.college._id;


        // 1. Validate task ID

        if (!mongoose.isObjectIdOrHexString(taskId)) {
            throw new ApiError(
                400,
                "Invalid maintenance task ID"
            );
        }


        // 2. Validate review fields

        const reviewNotes = validateString(
            req.body?.reviewNotes,
            "Review notes",
            10,
            2000
        );

        const restoreEquipment =
            req.body?.restoreEquipment;

        if (typeof restoreEquipment !== "boolean") {
            throw new ApiError(
                400,
                "restoreEquipment must be a boolean"
            );
        }


        // 3. Start transaction

        const result = await withTransaction(
            async (session) => {

                const task = await MaintenanceTask.findOne({
                    _id: taskId,
                    collegeId
                }).session(session);

                if (!task) {
                    throw new ApiError(
                        404,
                        "Maintenance task not found"
                    );
                }

                if (task.status !== "awaiting_review") {
                    throw new ApiError(
                        409,
                        "Task is not awaiting review"
                    );
                }

                if (
                    !maintenanceOutcomes.includes(task.outcome)
                ) {
                    throw new ApiError(
                        409,
                        "Invalid submitted maintenance outcome"
                    );
                }


                // 4. Retrieve equipment

                const equipment = await Equipment.findOne({
                    _id: task.equipmentId,
                    collegeId,
                    laboratoryId: task.laboratoryId
                }).session(session);

                if (
                    !equipment ||
                    equipment.status !== "under_maintenance"
                ) {
                    throw new ApiError(
                        409,
                        "Equipment maintenance status is inconsistent"
                    );
                }


                // 5. Validate restoration request

                if (
                    restoreEquipment &&
                    task.outcome !== "repaired"
                ) {
                    throw new ApiError(
                        409,
                        "Equipment cannot be restored for this outcome"
                    );
                }

                const now = new Date();


                // 6. Update linked fault reports

                if (task.maintenanceType === "corrective") {

                    const faultFilter = {
                        _id: {
                            $in: task.faultReportIds
                        },
                        collegeId,
                        equipmentId: equipment._id,
                        laboratoryId: task.laboratoryId,
                        status: "in_progress"
                    };

                    const linkedFaultCount =
                        await FaultReport.countDocuments(
                            faultFilter
                        ).session(session);

                    if (
                        linkedFaultCount !==
                        task.faultReportIds.length
                    ) {
                        throw new ApiError(
                            409,
                            "Linked fault reports are inconsistent"
                        );
                    }

                    if (task.outcome === "repaired") {

                        await FaultReport.updateMany(
                            faultFilter,
                            {
                                $set: {
                                    status: "resolved",

                                    resolvedBy:
                                        req.membership._id,

                                    resolvedAt: now,

                                    resolutionNotes:
                                        task.resolutionNotes
                                }
                            },
                            {
                                session,
                                runValidators: true
                            }
                        );

                    } else {

                        await FaultReport.updateMany(
                            faultFilter,
                            {
                                $set: {
                                    status: "verified"
                                }
                            },
                            {
                                session,
                                runValidators: true
                            }
                        );
                    }
                }


                // 7. Check remaining confirmed faults

                const remainingFaults =
                    await FaultReport.countDocuments({
                        collegeId,
                        equipmentId: equipment._id,
                        status: {
                            $in: ["verified", "in_progress"]
                        }
                    }).session(session);


                // 8. Determine final equipment status

                if (restoreEquipment) {

                    if (remainingFaults > 0) {
                        throw new ApiError(
                            409,
                            "Equipment still has unresolved confirmed faults"
                        );
                    }

                    const laboratory =
                        await Laboratory.findOne({
                            _id: task.laboratoryId,
                            collegeId,
                            isActive: true
                        }).session(session);

                    if (!laboratory) {
                        throw new ApiError(
                            409,
                            "Equipment laboratory is inactive"
                        );
                    }

                    equipment.status = "operational";

                } else {

                    equipment.status = "faulty";
                }

                await equipment.save({ session });


                // 9. Complete maintenance task

                task.status = "completed";

                task.reviewedBy = req.membership._id;

                task.reviewedAt = now;

                task.reviewNotes = reviewNotes;

                task.completedAt = now;

                await task.save({ session });


                // 10. Return final result

                return {
                    task,

                    equipment: {
                        _id: equipment._id,
                        name: equipment.name,
                        assetCode: equipment.assetCode,
                        status: equipment.status
                    },

                    remainingFaults
                };
            }
        );


        return res.status(200).json(
            new ApiResponse(
                200,
                result,
                "Maintenance work approved successfully"
            )
        );
    }
);

export const returnMaintenanceTask = asyncHandler(
    async (req, res) => {

        const { taskId } = req.params;

        const collegeId = req.college._id;

        // 1. Validate task ID

        if (!mongoose.isObjectIdOrHexString(taskId)) {
            throw new ApiError(
                400,
                "Invalid maintenance task ID"
            );
        }


        // 2. Validate review notes

        const reviewNotes = validateString(
            req.body?.reviewNotes,
            "Review notes",
            10,
            2000
        );


        // 3. Start transaction

        const task = await withTransaction(
            async (session) => {

                const task = await MaintenanceTask.findOne({
                    _id: taskId,
                    collegeId
                }).session(session);

                if (!task) {
                    throw new ApiError(
                        404,
                        "Maintenance task not found"
                    );
                }

                if (task.status !== "awaiting_review") {
                    throw new ApiError(
                        409,
                        "Task is not awaiting review"
                    );
                }


                // 4. Validate assigned technician

                await validateTechnician(
                    task.assignedTechnician,
                    collegeId,
                    session
                );


                // 5. Validate equipment

                const equipment = await Equipment.findOne({
                    _id: task.equipmentId,
                    collegeId,
                    laboratoryId: task.laboratoryId
                }).session(session);

                if (
                    !equipment ||
                    equipment.status !== "under_maintenance"
                ) {
                    throw new ApiError(
                        409,
                        "Equipment maintenance status is inconsistent"
                    );
                }


                // 6. Return task for further work

                task.status = "in_progress";

                task.reviewedBy = req.membership._id;

                task.reviewedAt = new Date();

                task.reviewNotes = reviewNotes;

                task.submittedAt = null;

                task.outcome = null;

                await task.save({ session });

                return task;
            }
        );


        return res.status(200).json(
            new ApiResponse(
                200,
                task,
                "Maintenance task returned for further work"
            )
        );
    }
);

export const cancelMaintenanceTask = asyncHandler(
    async (req, res) => {

        const { taskId } = req.params;

        const collegeId = req.college._id;

        // 1. Validate task ID

        if (!mongoose.isObjectIdOrHexString(taskId)) {
            throw new ApiError(
                400,
                "Invalid maintenance task ID"
            );
        }

        // 2. Validate cancellation reason

        const cancellationReason = validateString(
            req.body?.cancellationReason,
            "Cancellation reason",
            5,
            1000
        );

        // 3. Start transaction

        const result = await withTransaction(
            async (session) => {

                const task = await MaintenanceTask.findOne({
                    _id: taskId,
                    collegeId
                }).session(session);

                if (!task) {
                    throw new ApiError(
                        404,
                        "Maintenance task not found"
                    );
                }

                // 4. Check cancellation eligibility

                if (
                    !activeMaintenanceStatuses.includes(
                        task.status
                    )
                ) {
                    throw new ApiError(
                        409,
                        "Task cannot be cancelled"
                    );
                }

                // 5. Check whether maintenance has started

                const hasStarted = [
                    "in_progress",
                    "blocked",
                    "awaiting_review"
                ].includes(task.status);

                // 6. Retrieve equipment

                const equipment = await Equipment.findOne({
                    _id: task.equipmentId,
                    collegeId
                }).session(session);

                if (!equipment) {
                    throw new ApiError(
                        409,
                        "Maintenance equipment not found"
                    );
                }

                // 7. Handle started maintenance

                if (hasStarted) {

                    if (
                        equipment.status !== "under_maintenance" ||
                        !equipment.laboratoryId?.equals(
                            task.laboratoryId
                        )
                    ) {
                        throw new ApiError(
                            409,
                            "Equipment maintenance status is inconsistent"
                        );
                    }

                    // Restore linked corrective fault reports

                    if (
                        task.maintenanceType === "corrective"
                    ) {

                        const faultFilter = {
                            _id: {
                                $in: task.faultReportIds
                            },
                            collegeId,
                            equipmentId: equipment._id,
                            laboratoryId: task.laboratoryId,
                            status: "in_progress"
                        };

                        const linkedFaultCount =
                            await FaultReport.countDocuments(
                                faultFilter
                            ).session(session);

                        if (
                            linkedFaultCount !==
                            task.faultReportIds.length
                        ) {
                            throw new ApiError(
                                409,
                                "Linked fault reports are inconsistent"
                            );
                        }

                        await FaultReport.updateMany(
                            faultFilter,
                            {
                                $set: {
                                    status: "verified"
                                }
                            },
                            {
                                session,
                                runValidators: true
                            }
                        );
                    }

                    // Keep equipment unavailable

                    equipment.status = "faulty";
                }

                // Coordinate with equipment operations

                equipment.markModified("status");

                await equipment.save({ session });

                // 8. Cancel maintenance task

                task.status = "cancelled";

                task.cancelledBy = req.membership._id;

                task.cancelledAt = new Date();

                task.cancellationReason = cancellationReason;

                task.blockedReason = "";

                await task.save({ session });

                // 9. Return result

                return {
                    task,

                    equipment: {
                        _id: equipment._id,
                        name: equipment.name,
                        assetCode: equipment.assetCode,
                        status: equipment.status
                    }
                };
            }
        );

        return res.status(200).json(
            new ApiResponse(
                200,
                result,
                "Maintenance task cancelled successfully"
            )
        );
    }
);
