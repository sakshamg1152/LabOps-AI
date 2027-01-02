
import mongoose from "mongoose";

const sparePartRequestSchema = new mongoose.Schema(
    {
        collegeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "College",
            required: true,
            index: true
        },

        maintenanceTaskId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MaintenanceTask",
            required: true
        },

        inventoryItemId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "InventoryItem",
            required: true
        },

        requestedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Membership",
            required: true
        },

        quantityRequested: {
            type: Number,
            required: true,
            min: 1
        },

        quantityApproved: {
            type: Number,
            min: 0,
            default: 0
        },

        status: {
            type: String,
            enum: [
                "pending",
                "approved",
                "rejected",
                "partially_issued",
                "issued",
                "cancelled"
            ],
            default: "pending",
            required: true
        },

        reason: {
            type: String,
            required: true,
            trim: true,
            minlength: 5,
            maxlength: 500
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
            default: "",
            maxlength: 500
        },

        quantityIssued: {
            type: Number,
            min: 0,
            default: 0
        },

        issuedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Membership",
            default: null
        },

        issuedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

sparePartRequestSchema.index({
    collegeId: 1,
    maintenanceTaskId: 1,
    createdAt: -1
});

sparePartRequestSchema.index({
    collegeId: 1,
    status: 1,
    createdAt: -1
});

sparePartRequestSchema.index({
    collegeId: 1,
    inventoryItemId: 1,
    status: 1
});

const SparePartRequest = mongoose.model(
    "SparePartRequest",
    sparePartRequestSchema
);

export default SparePartRequest;
