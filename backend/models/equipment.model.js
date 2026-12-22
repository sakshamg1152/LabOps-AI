import mongoose from "mongoose";
import crypto from "crypto";

const equipmentSchema = new mongoose.Schema(
    {
        collegeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "College",
            required: true
        },

        laboratoryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Laboratory",
            default: null
        },

        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        assetCode: {
            type: String,
            required: true,
            trim: true,
            uppercase: true,
            maxlength: 50,
            match: /^[A-Z0-9-]+$/
        },

        category: {
            type: String,
            enum: [
                "computer",
                "monitor",
                "keyboard",
                "mouse",
                "printer",
                "router",
                "switch",
                "projector",
                "ups",
                "other"
            ],
            required: true
        },

        manufacturer: {
            type: String,
            trim: true,
            maxlength: 100,
            default: ""
        },

        modelNumber: {
            type: String,
            trim: true,
            maxlength: 100,
            default: ""
        },

        serialNumber: {
            type: String,
            trim: true,
            maxlength: 100,
            default: ""
        },

        specifications: {
            type: Map,
            of: String,
            default: {}
        },

        purchaseDate: {
            type: Date,
            default: null
        },

        warrantyExpiryDate: {
            type: Date,
            default: null
        },

        purchaseCost: {
            type: Number,
            min: 0,
            default: null
        },

        status: {
            type: String,
            enum: [
                "operational",
                "faulty",
                "under_maintenance",
                "retired"
            ],
            default: "operational"
        },

        condition: {
            type: String,
            enum: ["excellent", "good", "fair", "poor"],
            default: "good"
        },

        qrToken: {
            type: String,
            unique: true,
            required: true,
            immutable: true,
            default: () => crypto.randomBytes(16).toString("hex")
        },

        description: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        },
        retiredAt: {
            type: Date,
            default: null
        },

        retiredBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        retirementReason: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

equipmentSchema.index(
    { collegeId: 1, assetCode: 1 },
    { unique: true }
);

equipmentSchema.index({
    collegeId: 1,
    laboratoryId: 1
});

equipmentSchema.index({
    collegeId: 1,
    status: 1
});

const Equipment = mongoose.model(
    "Equipment",
    equipmentSchema
);

export default Equipment;