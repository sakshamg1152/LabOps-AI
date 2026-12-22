import Membership from "../models/membership.model.js";
import Laboratory from "../models/laboratory.model.js";
import Equipment from "../models/equipment.model.js";
import Invitation from "../models/invitation.model.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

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

