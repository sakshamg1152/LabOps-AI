import mongoose from "mongoose";

const procurementRequestSchema = new mongoose.Schema(
    {
        collegeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "College",
            required: true,
            index: true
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
            default: 0,
            min: 0
        },

        quantityReceived: {
            type: Number,
            default: 0,
            min: 0
        },

        reason: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000
        },

        status: {
            type: String,
            enum: [
                "pending",
                "approved",
                "rejected",
                "ordered",
                "partially_received",
                "received",
                "cancelled"
            ],
            default: "pending",
            index: true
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

        supplier: {
            type: String,
            trim: true,
            maxlength: 200,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

procurementRequestSchema.index({
    collegeId: 1,
    status: 1,
    createdAt: -1
});

procurementRequestSchema.index({
    collegeId: 1,
    inventoryItemId: 1,
    createdAt: -1
});

const ProcurementRequest = mongoose.model(
    "ProcurementRequest",
    procurementRequestSchema
);

export default ProcurementRequest;