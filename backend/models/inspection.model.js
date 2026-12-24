import mongoose from "mongoose";

import {
    inspectionCategories,
    inspectionItemStatuses,
    inspectionTypes,
    inspectionStatuses
} from "../utils/inspectionValidation.js";


const checklistItemSchema = new mongoose.Schema(
    {
        category: {
            type: String,
            enum: inspectionCategories,
            required: true
        },

        status: {
            type: String,
            enum: inspectionItemStatuses,
            required: true
        },

        remarks: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        }
    },
    {
        _id: false
    }
);


const inspectionSchema = new mongoose.Schema(
    {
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

        inspectedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Membership",
            required: true
        },

        inspectionType: {
            type: String,
            enum: inspectionTypes,
            default: "routine"
        },

        checklist: {
            type: [checklistItemSchema],
            required: true,
            validate: {
                validator: function (items) {

                    const categories = new Set(
                        items.map(item => item.category)
                    );

                    return (
                        items.length === inspectionCategories.length &&
                        categories.size === inspectionCategories.length &&
                        inspectionCategories.every(
                            category => categories.has(category)
                        )
                    );
                },
                message: "All inspection categories must appear exactly once"
            }
        },

        overallStatus: {
            type: String,
            enum: inspectionStatuses,
            required: true
        },

        generalRemarks: {
            type: String,
            trim: true,
            maxlength: 2000,
            default: ""
        },

        followUpRequired: {
            type: Boolean,
            default: false
        },

        inspectedAt: {
            type: Date,
            default: Date.now,
            required: true
        }
    },
    {
        timestamps: true
    }
);


// Calculate overall inspection status

inspectionSchema.pre("validate", function () {

    const items = this.checklist;

    if (!items || items.length === 0) {
        return;
    }

    if (
        items.every(
            item => item.status === "not_applicable"
        )
    ) {
        this.invalidate(
            "checklist",
            "At least one inspection category must be applicable"
        );

        return;
    }

    if (
        items.some(
            item => item.status === "unsatisfactory"
        )
    ) {
        this.overallStatus = "unsatisfactory";

    } else if (
        items.some(
            item => item.status === "needs_attention"
        )
    ) {
        this.overallStatus = "needs_attention";

    } else {
        this.overallStatus = "satisfactory";
    }

    this.followUpRequired =
        this.overallStatus !== "satisfactory";
});


// Indexes

inspectionSchema.index({
    collegeId: 1,
    laboratoryId: 1,
    inspectedAt: -1
});

inspectionSchema.index({
    collegeId: 1,
    overallStatus: 1,
    inspectedAt: -1
});

inspectionSchema.index({
    collegeId: 1,
    inspectedBy: 1,
    inspectedAt: -1
});


const Inspection = mongoose.model(
    "Inspection",
    inspectionSchema
);

export default Inspection;