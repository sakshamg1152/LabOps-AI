import mongoose from "mongoose";

const faultReportSchema = new mongoose.Schema({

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

    reportedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Membership",
        required: true
    },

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

    category: {
        type: String,
        enum: [
            "hardware",
            "software",
            "network",
            "power",
            "peripheral",
            "other"
        ],
        required: true
    },

    reportedSeverity: {
        type: String,
        enum: [
            "low",
            "medium",
            "high",
            "critical"
        ],
        default: "medium"
    },

    verifiedSeverity: {
        type: String,
        enum: [
            "low",
            "medium",
            "high",
            "critical"
        ],
        default: null
    },

    status: {
        type: String,
        enum: [
            "pending",
            "verified",
            "in_progress",
            "resolved",
            "rejected"
        ],
        default: "pending"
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
        maxlength: 1000,
        default: ""
    },

    resolvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Membership",
        default: null
    },

    resolvedAt: {
        type: Date,
        default: null
    },

    resolutionNotes: {
        type: String,
        trim: true,
        maxlength: 2000,
        default: ""
    }

}, {
    timestamps: true
});


faultReportSchema.index({
    collegeId: 1,
    laboratoryId: 1,
    status: 1,
    createdAt: -1
});

faultReportSchema.index({
    collegeId: 1,
    equipmentId: 1,
    createdAt: -1
});

faultReportSchema.index({
    collegeId: 1,
    reportedBy: 1,
    createdAt: -1
});

faultReportSchema.index({
    collegeId: 1,
    equipmentId: 1,
    status: 1
});

const FaultReport = mongoose.model(
    "FaultReport",
    faultReportSchema
);

export default FaultReport;