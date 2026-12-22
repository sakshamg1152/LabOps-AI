
import mongoose from "mongoose";
import crypto from "node:crypto";

const invitationSchema = new mongoose.Schema(
    {
        collegeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "College",
            required: true
        },

        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            maxlength: 254,
            match: [
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                "Invalid email address"
            ]
        },

        role: {
            type: String,
            enum: [
                "faculty",
                "lab_assistant",
                "technician"
            ],
            required: true
        },

        tokenHash: {
            type: String,
            required: true,
            unique: true,
            select: false,
            match: /^[a-f0-9]{64}$/
        },

        invitedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        status: {
            type: String,
            enum: [
                "pending",
                "accepted",
                "revoked",
                "expired"
            ],
            default: "pending"
        },

        expiresAt: {
            type: Date,
            required: true
        },

        acceptedAt: {
            type: Date,
            default: null
        },

        acceptedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
    },
    {
        timestamps: true,

        toJSON: {
            transform: (doc, ret) => {
                delete ret.tokenHash;
                return ret;
            }
        }
    }
);

invitationSchema.index({
    collegeId: 1,
    email: 1,
    status: 1
});

invitationSchema.index(
    { collegeId: 1, email: 1 },
    {
        unique: true,
        partialFilterExpression: {
            status: "pending"
        }
    }
);


invitationSchema.statics.generateToken = function () {
    return crypto.randomBytes(32).toString("hex");
};

invitationSchema.statics.hashToken = function (token) {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};

invitationSchema.methods.isExpired = function () {
    return this.expiresAt.getTime() <= Date.now();
};

invitationSchema.methods.isUsable = function () {
    return (
        this.status === "pending" &&
        !this.isExpired()
    );
};


const Invitation = mongoose.model(
    "Invitation",
    invitationSchema
);

export default Invitation;
