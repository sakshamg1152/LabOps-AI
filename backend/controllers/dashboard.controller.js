import Membership from "../models/membership.model.js";
import Laboratory from "../models/laboratory.model.js";
import Equipment from "../models/equipment.model.js";
import Invitation from "../models/invitation.model.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { DateTime } from "luxon";
import FaultReport from "../models/faultReport.model.js";
import Booking from "../models/booking.model.js";
import Inspection from "../models/inspection.model.js";
import MaintenanceTask from "../models/maintenanceTask.model.js";

import {
    activeMaintenanceStatuses
} from "../utils/maintenanceValidation.js";

const getCount = (data, key) => {

    const result = data.find(
        item => item._id === key
    );

    return result?.count ?? 0;
};

export const getAdminDashboard = asyncHandler(async (req, res) => {

    const collegeId = req.college._id;
    const now = new Date();

    const [
        studentStats,
        staffStats,
        laboratoryStats,
        equipmentStats,
        unallocatedEquipment,
        pendingInvitations,
        equipmentCategories
    ] = await Promise.all([

        // Student statistics
        Membership.aggregate([
            {
                $match: {
                    collegeId,
                    role: "student"
                }
            },
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 }
                }
            }
        ]),

        // Staff statistics
        Membership.aggregate([
            {
                $match: {
                    collegeId,
                    role: {
                        $in: [
                            "faculty",
                            "lab_assistant",
                            "technician"
                        ]
                    }
                }
            },
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 }
                }
            }
        ]),

        // Laboratory statistics
        Laboratory.aggregate([
            {
                $match: { collegeId }
            },
            {
                $group: {
                    _id: "$isActive",
                    count: { $sum: 1 },
                    capacity: { $sum: "$capacity" }
                }
            }
        ]),

        // Equipment status statistics
        Equipment.aggregate([
            {
                $match: { collegeId }
            },
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 }
                }
            }
        ]),

        // Unallocated equipment
        Equipment.countDocuments({
            collegeId,
            laboratoryId: null
        }),

        // Valid pending invitations
        Invitation.countDocuments({
            collegeId,
            status: "pending",
            expiresAt: { $gt: now }
        }),

        // Equipment category distribution
        Equipment.aggregate([
            {
                $match: { collegeId }
            },
            {
                $group: {
                    _id: "$category",
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { count: -1 }
            }
        ])
    ]);

    const totalStudents = studentStats.reduce(
        (sum, item) => sum + item.count, 0
    );

    const totalStaff = staffStats.reduce(
        (sum, item) => sum + item.count, 0
    );

    const totalLaboratories = laboratoryStats.reduce(
        (sum, item) => sum + item.count, 0
    );

    const totalEquipment = equipmentStats.reduce(
        (sum, item) => sum + item.count, 0
    );

    const operationalEquipment = getCount(
        equipmentStats, "operational"
    );

    const operationalPercentage = totalEquipment === 0
        ? 0
        : Number(
            ((operationalEquipment / totalEquipment) * 100)
                .toFixed(2)
        );

    const dashboard = {

        students: {
            total: totalStudents,
            active: getCount(studentStats, "active"),
            pending: getCount(studentStats, "pending"),
            suspended: getCount(studentStats, "suspended"),
            rejected: getCount(studentStats, "rejected"),
            revoked: getCount(studentStats, "revoked")
        },

        staff: {
            total: totalStaff,
            active: getCount(staffStats, "active"),
            pending: getCount(staffStats, "pending"),
            suspended: getCount(staffStats, "suspended"),
            rejected: getCount(staffStats, "rejected"),
            revoked: getCount(staffStats, "revoked"),
            pendingInvitations
        },

        laboratories: {
            total: totalLaboratories,
            active: getCount(laboratoryStats, true),
            inactive: getCount(laboratoryStats, false),

            totalActiveCapacity: laboratoryStats.find(
                item => item._id === true
            )?.capacity ?? 0
        },

        equipment: {
            total: totalEquipment,
            operational: operationalEquipment,
            faulty: getCount(equipmentStats, "faulty"),

            underMaintenance: getCount(
                equipmentStats, "under_maintenance"
            ),

            retired: getCount(equipmentStats, "retired"),
            unallocated: unallocatedEquipment,
            operationalPercentage,

            categories: equipmentCategories.map(item => ({
                category: item._id,
                count: item.count
            }))
        },

        generatedAt: new Date()
    };

    return res.status(200).json(
        new ApiResponse(
            200,
            dashboard,
            "Dashboard statistics fetched successfully"
        )
    );
});


export const getLabAssistantDashboard = asyncHandler(
    async (req, res) => {

        const collegeId = req.college._id;
        const membershipId = req.membership._id;

        const timezone = req.college.settings.timezone;

        const now = DateTime.now().setZone(timezone);

        const todayStart = now.startOf("day").toJSDate();

        const todayEnd = now
            .startOf("day")
            .plus({ days: 1 })
            .toJSDate();

        const currentTime = now.toJSDate();


        // 1. Fetch assigned laboratories

        const laboratories = await Laboratory.find({
            collegeId,
            assignedLabAssistants: membershipId,
            isActive: true
        }).select("name code location capacity");


        const laboratoryIds = laboratories.map(
            lab => lab._id
        );


        const baseFilter = {
            collegeId,
            laboratoryId: { $in: laboratoryIds }
        };


        // 2. Fetch dashboard statistics

        const [
            equipmentStats,
            faultStats,
            bookingStats,
            pendingBookings,
            todaysBookings,
            inspectionStats,
            todaysInspections,
            inspectedLaboratories
        ] = await Promise.all([

            Equipment.aggregate([
                { $match: baseFilter },
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 }
                    }
                }
            ]),

            FaultReport.aggregate([
                { $match: baseFilter },
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 }
                    }
                }
            ]),

            Booking.aggregate([
                { $match: baseFilter },
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 }
                    }
                }
            ]),

            Booking.countDocuments({
                ...baseFilter,
                status: "pending",
                startTime: { $gt: currentTime }
            }),

            Booking.countDocuments({
                ...baseFilter,
                status: "approved",
                startTime: { $lt: todayEnd },
                endTime: { $gt: todayStart }
            }),

            Inspection.aggregate([
                { $match: baseFilter },
                {
                    $group: {
                        _id: "$overallStatus",
                        count: { $sum: 1 }
                    }
                }
            ]),

            Inspection.countDocuments({
                ...baseFilter,
                inspectedAt: {
                    $gte: todayStart,
                    $lt: todayEnd
                }
            }),

            Inspection.distinct("laboratoryId", {
                ...baseFilter,
                inspectedAt: {
                    $gte: todayStart,
                    $lt: todayEnd
                }
            })

        ]);


        // 3. Calculate totals

        const totalEquipment = equipmentStats.reduce(
            (sum, item) => sum + item.count,
            0
        );

        const totalFaults = faultStats.reduce(
            (sum, item) => sum + item.count,
            0
        );

        const totalBookings = bookingStats.reduce(
            (sum, item) => sum + item.count,
            0
        );

        const totalInspections = inspectionStats.reduce(
            (sum, item) => sum + item.count,
            0
        );

        const operationalEquipment = getCount(
            equipmentStats,
            "operational"
        );

        const operationalPercentage =
            totalEquipment === 0
                ? 0
                : Number(
                    (
                        operationalEquipment /
                        totalEquipment * 100
                    ).toFixed(2)
                );


        // 4. Find laboratories not inspected today

        const inspectedLabIds = new Set(
            inspectedLaboratories.map(
                id => id.toString()
            )
        );

        const uninspectedLaboratories = laboratories.filter(
            lab => !inspectedLabIds.has(lab._id.toString())
        );


        // 5. Prepare dashboard response

        const dashboard = {

            laboratories: {
                total: laboratories.length,

                totalCapacity: laboratories.reduce(
                    (sum, lab) => sum + lab.capacity,
                    0
                ),

                inspectedToday: inspectedLabIds.size,

                notInspectedToday:
                    uninspectedLaboratories.length,

                items: laboratories,

                uninspectedLaboratories
            },

            equipment: {
                total: totalEquipment,

                operational: operationalEquipment,

                faulty: getCount(
                    equipmentStats, "faulty"
                ),

                underMaintenance: getCount(
                    equipmentStats, "under_maintenance"
                ),

                retired: getCount(
                    equipmentStats, "retired"
                ),

                operationalPercentage
            },

            faults: {
                total: totalFaults,

                pending: getCount(
                    faultStats, "pending"
                ),

                verified: getCount(
                    faultStats, "verified"
                ),

                inProgress: getCount(
                    faultStats, "in_progress"
                ),

                resolved: getCount(
                    faultStats, "resolved"
                ),

                rejected: getCount(
                    faultStats, "rejected"
                )
            },

            bookings: {
                total: totalBookings,

                pending: pendingBookings,

                totalPending: getCount(
                    bookingStats, "pending"
                ),

                approved: getCount(
                    bookingStats, "approved"
                ),

                rejected: getCount(
                    bookingStats, "rejected"
                ),

                cancelled: getCount(
                    bookingStats, "cancelled"
                ),

                completed: getCount(
                    bookingStats, "completed"
                ),

                today: todaysBookings
            },

            inspections: {
                total: totalInspections,

                satisfactory: getCount(
                    inspectionStats, "satisfactory"
                ),

                needsAttention: getCount(
                    inspectionStats, "needs_attention"
                ),

                unsatisfactory: getCount(
                    inspectionStats, "unsatisfactory"
                ),

                today: todaysInspections
            },

            timezone,

            generatedAt: new Date()
        };


        return res.status(200).json(
            new ApiResponse(
                200,
                dashboard,
                "Lab assistant dashboard fetched successfully"
            )
        );
    }
);


export const getStudentDashboard = asyncHandler(
    async (req, res) => {

        const collegeId = req.college._id;
        const membershipId = req.membership._id;

        const now = new Date();

        // Personal booking filter

        const bookingFilter = {
            collegeId,
            bookedBy: membershipId
        };

        // Personal fault report filter

        const faultFilter = {
            collegeId,
            reportedBy: membershipId
        };

        // 1. Fetch dashboard information

        const [
            activeLaboratories,
            bookingStats,
            faultStats,
            upcomingBookingCount,
            pendingBookingCount,
            upcomingBookings,
            recentFaultReports
        ] = await Promise.all([

            Laboratory.countDocuments({
                collegeId,
                isActive: true
            }),

            Booking.aggregate([
                { $match: bookingFilter },
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 }
                    }
                }
            ]),

            FaultReport.aggregate([
                { $match: faultFilter },
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 }
                    }
                }
            ]),

            Booking.countDocuments({
                ...bookingFilter,
                status: "approved",
                startTime: { $gt: now }
            }),

            Booking.countDocuments({
                ...bookingFilter,
                status: "pending",
                startTime: { $gt: now }
            }),

            Booking.find({
                ...bookingFilter,
                status: "approved",
                startTime: { $gt: now }
            })
                .populate({
                    path: "laboratoryId",
                    match: { collegeId },
                    select: "name code location isActive"
                })
                .sort({ startTime: 1 })
                .limit(5),

            FaultReport.find(faultFilter)
                .populate({
                    path: "equipmentId",
                    match: { collegeId },
                    select: "name assetCode category status"
                })
                .populate({
                    path: "laboratoryId",
                    match: { collegeId },
                    select: "name code location"
                })
                .sort({ createdAt: -1 })
                .limit(5)

        ]);

        // 2. Calculate total records

        const totalBookings = bookingStats.reduce(
            (sum, item) => sum + item.count,
            0
        );

        const totalFaultReports = faultStats.reduce(
            (sum, item) => sum + item.count,
            0
        );

        // 3. Prepare dashboard response

        const dashboard = {

            laboratories: {
                active: activeLaboratories
            },

            bookings: {
                total: totalBookings,

                pending: getCount(
                    bookingStats, "pending"
                ),

                approved: getCount(
                    bookingStats, "approved"
                ),

                rejected: getCount(
                    bookingStats, "rejected"
                ),

                cancelled: getCount(
                    bookingStats, "cancelled"
                ),

                completed: getCount(
                    bookingStats, "completed"
                ),

                upcoming: upcomingBookingCount,

                pendingUpcoming: pendingBookingCount
            },

            faults: {
                total: totalFaultReports,

                pending: getCount(
                    faultStats, "pending"
                ),

                verified: getCount(
                    faultStats, "verified"
                ),

                inProgress: getCount(
                    faultStats, "in_progress"
                ),

                resolved: getCount(
                    faultStats, "resolved"
                ),

                rejected: getCount(
                    faultStats, "rejected"
                )
            },

            upcomingBookings,

            recentFaultReports,

            bookingPolicies: {
                studentBookingEnabled:
                    req.college.settings.studentBookingEnabled,

                bookingApprovalRequired:
                    req.college.settings.bookingApprovalRequired
            },

            timezone: req.college.settings.timezone,

            generatedAt: new Date()
        };

        return res.status(200).json(
            new ApiResponse(
                200,
                dashboard,
                "Student dashboard fetched successfully"
            )
        );
    }
);


export const getFacultyDashboard = asyncHandler(
    async (req, res) => {

        const collegeId = req.college._id;
        const membershipId = req.membership._id;

        const now = new Date();

        const bookingFilter = {
            collegeId,
            bookedBy: membershipId
        };

        const faultFilter = {
            collegeId,
            reportedBy: membershipId
        };

        const upcomingFilter = {
            ...bookingFilter,
            status: "approved",
            startTime: { $gt: now }
        };


        // 1. Fetch dashboard information

        const [
            activeLaboratories,
            bookingStats,
            bookingTypeStats,
            upcomingTypeStats,
            pendingBookingCount,
            faultStats,
            upcomingBookings,
            upcomingFullLabBookings,
            recentFaultReports
        ] = await Promise.all([

            Laboratory.countDocuments({
                collegeId,
                isActive: true
            }),

            Booking.aggregate([
                { $match: bookingFilter },
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 }
                    }
                }
            ]),

            Booking.aggregate([
                { $match: bookingFilter },
                {
                    $group: {
                        _id: "$bookingType",
                        count: { $sum: 1 }
                    }
                }
            ]),

            Booking.aggregate([
                { $match: upcomingFilter },
                {
                    $group: {
                        _id: "$bookingType",
                        count: { $sum: 1 }
                    }
                }
            ]),

            Booking.countDocuments({
                ...bookingFilter,
                status: "pending",
                startTime: { $gt: now }
            }),

            FaultReport.aggregate([
                { $match: faultFilter },
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 }
                    }
                }
            ]),

            Booking.find(upcomingFilter)
                .populate({
                    path: "laboratoryId",
                    match: { collegeId },
                    select: "name code location capacity isActive"
                })
                .sort({ startTime: 1 })
                .limit(5),

            Booking.find({
                ...upcomingFilter,
                bookingType: "full_lab"
            })
                .populate({
                    path: "laboratoryId",
                    match: { collegeId },
                    select: "name code location capacity isActive"
                })
                .sort({ startTime: 1 })
                .limit(5),

            FaultReport.find(faultFilter)
                .populate({
                    path: "equipmentId",
                    match: { collegeId },
                    select: "name assetCode category status"
                })
                .populate({
                    path: "laboratoryId",
                    match: { collegeId },
                    select: "name code location"
                })
                .sort({ createdAt: -1 })
                .limit(5)

        ]);


        // 2. Calculate totals

        const totalBookings = bookingStats.reduce(
            (sum, item) => sum + item.count,
            0
        );

        const totalFaultReports = faultStats.reduce(
            (sum, item) => sum + item.count,
            0
        );

        const upcomingIndividual = getCount(
            upcomingTypeStats, "individual"
        );

        const upcomingFullLab = getCount(
            upcomingTypeStats, "full_lab"
        );


        // 3. Prepare dashboard response

        const dashboard = {

            laboratories: {
                active: activeLaboratories
            },

            bookings: {
                total: totalBookings,

                pending: getCount(
                    bookingStats, "pending"
                ),

                approved: getCount(
                    bookingStats, "approved"
                ),

                rejected: getCount(
                    bookingStats, "rejected"
                ),

                cancelled: getCount(
                    bookingStats, "cancelled"
                ),

                completed: getCount(
                    bookingStats, "completed"
                ),

                individual: getCount(
                    bookingTypeStats, "individual"
                ),

                fullLab: getCount(
                    bookingTypeStats, "full_lab"
                ),

                upcoming:
                    upcomingIndividual + upcomingFullLab,

                upcomingIndividual,

                upcomingFullLab,

                pendingUpcoming: pendingBookingCount
            },

            faults: {
                total: totalFaultReports,

                pending: getCount(
                    faultStats, "pending"
                ),

                verified: getCount(
                    faultStats, "verified"
                ),

                inProgress: getCount(
                    faultStats, "in_progress"
                ),

                resolved: getCount(
                    faultStats, "resolved"
                ),

                rejected: getCount(
                    faultStats, "rejected"
                )
            },

            upcomingBookings,

            upcomingFullLabBookings,

            recentFaultReports,

            bookingPolicies: {
                bookingApprovalRequired:
                    req.college.settings.bookingApprovalRequired
            },

            timezone: req.college.settings.timezone,

            generatedAt: new Date()
        };


        return res.status(200).json(
            new ApiResponse(
                200,
                dashboard,
                "Faculty dashboard fetched successfully"
            )
        );
    }
);


export const getTechnicianDashboard = asyncHandler(
    async (req, res) => {

        const collegeId = req.college._id;

        const membershipId = req.membership._id;

        const now = new Date();


        // 1. Define base filters

        const taskFilter = {
            collegeId,
            assignedTechnician: membershipId
        };

        const activeFilter = {
            ...taskFilter,
            status: {
                $in: activeMaintenanceStatuses
            }
        };

        const actionableFilter = {
            ...taskFilter,
            status: {
                $in: [
                    "assigned",
                    "in_progress",
                    "blocked"
                ]
            }
        };


        // 2. Fetch dashboard data concurrently

        const [
            statusStats,
            priorityStats,
            typeStats,
            overdueCount,
            upcomingTasks,
            overdueTasks,
            recentCompletedTasks
        ] = await Promise.all([

            // Group tasks by status

            MaintenanceTask.aggregate([
                { $match: taskFilter },
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 }
                    }
                }
            ]),


            // Group active tasks by priority

            MaintenanceTask.aggregate([
                { $match: activeFilter },
                {
                    $group: {
                        _id: "$priority",
                        count: { $sum: 1 }
                    }
                }
            ]),


            // Group tasks by maintenance type

            MaintenanceTask.aggregate([
                { $match: taskFilter },
                {
                    $group: {
                        _id: "$maintenanceType",
                        count: { $sum: 1 }
                    }
                }
            ]),


            // Count overdue active tasks

            MaintenanceTask.countDocuments({
                ...activeFilter,
                dueDate: {
                    $ne: null,
                    $lt: now
                }
            }),


            // Upcoming maintenance deadlines

            MaintenanceTask.find({
                ...actionableFilter,
                dueDate: {
                    $gte: now
                }
            })
                .populate({
                    path: "equipmentId",
                    match: { collegeId },
                    select: "name assetCode status"
                })
                .populate({
                    path: "laboratoryId",
                    match: { collegeId },
                    select: "name code location"
                })
                .sort({ dueDate: 1 })
                .limit(5),


            // Overdue actionable tasks

            MaintenanceTask.find({
                ...actionableFilter,
                dueDate: {
                    $ne: null,
                    $lt: now
                }
            })
                .populate({
                    path: "equipmentId",
                    match: { collegeId },
                    select: "name assetCode status"
                })
                .populate({
                    path: "laboratoryId",
                    match: { collegeId },
                    select: "name code location"
                })
                .sort({ dueDate: 1 })
                .limit(5),


            // Recently completed maintenance

            MaintenanceTask.find({
                ...taskFilter,
                status: "completed"
            })
                .populate({
                    path: "equipmentId",
                    match: { collegeId },
                    select: "name assetCode status"
                })
                .populate({
                    path: "laboratoryId",
                    match: { collegeId },
                    select: "name code location"
                })
                .sort({ completedAt: -1 })
                .limit(5)
        ]);


        // 3. Extract status counts

        const assigned =
            getCount(statusStats, "assigned");

        const inProgress =
            getCount(statusStats, "in_progress");

        const blocked =
            getCount(statusStats, "blocked");

        const awaitingReview =
            getCount(statusStats, "awaiting_review");

        const completed =
            getCount(statusStats, "completed");

        const cancelled =
            getCount(statusStats, "cancelled");

        const pendingAssignment =
            getCount(statusStats, "pending_assignment");


        // 4. Calculate total and active tasks

        const total = statusStats.reduce(
            (sum, item) => sum + item.count,
            0
        );

        const totalActive = statusStats
            .filter(item =>
                activeMaintenanceStatuses.includes(item._id)
            )
            .reduce(
                (sum, item) => sum + item.count,
                0
            );


        // 5. Prepare dashboard response

        const dashboard = {

            maintenance: {
                total,
                totalActive,
                pendingAssignment,
                assigned,
                inProgress,
                blocked,
                awaitingReview,
                completed,
                cancelled,
                overdue: overdueCount
            },

            priorities: {
                critical: getCount(priorityStats, "critical"),
                high: getCount(priorityStats, "high"),
                medium: getCount(priorityStats, "medium"),
                low: getCount(priorityStats, "low")
            },

            maintenanceTypes: {
                corrective: getCount(typeStats, "corrective"),
                preventive: getCount(typeStats, "preventive")
            },

            upcomingTasks,

            overdueTasks,

            recentCompletedTasks,

            timezone: req.college.settings.timezone,

            generatedAt: now
        };


        return res.status(200).json(
            new ApiResponse(
                200,
                dashboard,
                "Technician dashboard fetched successfully"
            )
        );
    }
);

