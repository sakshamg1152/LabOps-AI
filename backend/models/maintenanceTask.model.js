import mongoose from "mongoose";

import {
    maintenanceTypes,
    maintenancePriorities,
    maintenanceStatuses,
    maintenanceOutcomes,
    activeMaintenanceStatuses
} from "../utils/maintenanceValidation.js";

const maintenanceTaskSchema = new mongoose.Schema({

    // 1. Institutional and equipment information

    collegeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "College",
        required: true
    },

    laboratoryId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Laboratory",
        required: true
    },

    equipmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Equipment",
        required: true
    },

    faultReportIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "FaultReport"
    }],

    // 2. Task information

    title: {
        type: String,
        required: true,
        trim: true,
        minlength: 5,
        maxlength: 150
    },

    description: {
        type: String,
        required: true,
        trim: true,
        minlength: 10,
        maxlength: 2000
    },

    maintenanceType: {
        type: String,
        enum: maintenanceTypes,
        required: true
    },

    priority: {
        type: String,
        enum: maintenancePriorities,
        default: "medium"
    },

    status: {
        type: String,
        enum: maintenanceStatuses,
        default: "pending_assignment"
    },

    // 3. Creation and assignment

    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Membership",
        required: true
    },

    assignedTechnician: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Membership",
        default: null
    },

    assignedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Membership",
        default: null
    },

    assignedAt: {
        type: Date,
        default: null
    },

    startedAt: {
        type: Date,
        default: null
    },

    dueDate: {
        type: Date,
        default: null
    },

    // 4. Maintenance work information

    diagnosis: {
        type: String,
        trim: true,
        maxlength: 3000,
        default: ""
    },

    workPerformed: {
        type: String,
        trim: true,
        maxlength: 3000,
        default: ""
    },

    resolutionNotes: {
        type: String,
        trim: true,
        maxlength: 2000,
        default: ""
    },

    blockedReason: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: ""
    },

    outcome: {
        type: String,
        enum: maintenanceOutcomes,
        default: null
    },

    // 5. Resolution submission and review

    submittedAt: {
        type: Date,
        default: null
    },

    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Membership",
        default: null
    },

    reviewedAt: {
        type: Date,
        default: null
    },

    reviewNotes: {
        type: String,
        trim: true,
        maxlength: 2000,
        default: ""
    },

    completedAt: {
        type: Date,
        default: null
    },

    // 6. Cancellation information

    cancelledBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Membership",
        default: null
    },

    cancelledAt: {
        type: Date,
        default: null
    },

    cancellationReason: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: ""
    }

}, {
    timestamps: true
});

// Schema-level validation

maintenanceTaskSchema.pre("validate", function () {

    const reportIds = this.faultReportIds || [];

    if (
        this.maintenanceType === "corrective" &&
        reportIds.length === 0
    ) {
        this.invalidate(
            "faultReportIds",
            "Corrective maintenance requires a fault report"
        );
    }

    const uniqueIds = new Set(
        reportIds.map(id => String(id))
    );

    if (uniqueIds.size !== reportIds.length) {
        this.invalidate(
            "faultReportIds",
            "Duplicate fault reports are not allowed"
        );
    }

});

// Database indexes

maintenanceTaskSchema.index({
    collegeId: 1,
    status: 1,
    createdAt: -1
});

maintenanceTaskSchema.index({
    collegeId: 1,
    assignedTechnician: 1,
    status: 1
});

maintenanceTaskSchema.index({
    collegeId: 1,
    equipmentId: 1,
    createdAt: -1
});

maintenanceTaskSchema.index({
    collegeId: 1,
    laboratoryId: 1,
    status: 1
});

maintenanceTaskSchema.index({
    collegeId: 1,
    faultReportIds: 1
});

// Only one active maintenance task per equipment

maintenanceTaskSchema.index(
    {
        collegeId: 1,
        equipmentId: 1
    },
    {
        unique: true,
        partialFilterExpression: {
            status: {
                $in: activeMaintenanceStatuses
            }
        },
        name: "unique_active_equipment_maintenance"
    }
);

const MaintenanceTask = mongoose.model(
    "MaintenanceTask",
    maintenanceTaskSchema
);

export default MaintenanceTask;