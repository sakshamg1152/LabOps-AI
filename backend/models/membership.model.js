
import mongoose from "mongoose";

const membershipSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        collegeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "College",
            required: true
        },

        role: {
            type: String,
            enum: [
                "administrator",
                "student",
                "faculty",
                "lab_assistant",
                "technician"
            ],
            required: true
        },

        status: {
            type: String,
            enum: [
                "pending",
                "active",
                "rejected",
                "suspended",
                "revoked"
            ],
            default: "pending"
        },

        department: {
            type: String,
            trim: true,
            maxlength: 100,
            required: function () {
                return this.role === "student";
            }
        },

        enrollmentNumber: {
            type: String,
            trim: true,
            uppercase: true,
            maxlength: 50,
            required: function () {
                return this.role === "student";
            }
        },

        graduationYear: {
            type: Number,
            min: 1900,
            max: 2100,
            validate: {
                validator: Number.isInteger,
                message: "Graduation year must be an integer"
            },
            required: function () {
                return this.role === "student";
            }
        },

        designation: {
            type: String,
            trim: true,
            maxlength: 100,
            required: function () {
                return this.role === "administrator";
            }
        },

        invitationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Invitation",
            default: null
        },

        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        joinedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

membershipSchema.index(
    { userId: 1, collegeId: 1 },
    { unique: true }
);

membershipSchema.index(
    { collegeId: 1, enrollmentNumber: 1 },
    {
        unique: true,
        partialFilterExpression: {
            role: "student",
            enrollmentNumber: { $type: "string" }
        }
    }
);

membershipSchema.index({
    collegeId: 1,
    role: 1,
    status: 1
});

membershipSchema.methods.isActiveMembership =
    function () {
        return this.status === "active";
    };


membershipSchema.methods.hasRole =
    function (...allowedRoles) {
        return (
            this.isActiveMembership() &&
            allowedRoles.includes(this.role)
        );
    };

const Membership = mongoose.model(
    "Membership",
    membershipSchema
);

export default Membership;
