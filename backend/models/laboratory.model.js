import mongoose from "mongoose";

const laboratorySchema = new mongoose.Schema(
    {
        collegeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "College",
            required: true
        },

        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        code: {
            type: String,
            required: true,
            trim: true,
            uppercase: true,
            maxlength: 30,
            match: /^[A-Z0-9-]+$/
        },

        department: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        location: {
            type: String,
            required: true,
            trim: true,
            maxlength: 200
        },

        type: {
            type: String,
            enum: ["computer", "other"],
            default: "computer"
        },

        capacity: {
            type: Number,
            required: true,
            min: 1,
            validate: {
                validator: Number.isInteger,
                message: "Capacity must be an integer"
            }
        },

        description: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        },

        assignedLabAssistants: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Membership"
            }
        ],

        isActive: {
            type: Boolean,
            default: true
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

laboratorySchema.index(
    { collegeId: 1, code: 1 },
    { unique: true }
);

laboratorySchema.index({
    collegeId: 1,
    isActive: 1
});

laboratorySchema.index({
    collegeId: 1,
    assignedLabAssistants: 1,
    isActive: 1
});

const Laboratory = mongoose.model(
    "Laboratory",
    laboratorySchema
);

export default Laboratory;