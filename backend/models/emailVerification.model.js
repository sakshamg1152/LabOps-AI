import mongoose from "mongoose";

const emailVerificationSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            maxlength: 254
        },

        tokenHash: {
            type: String,
            required: true,
            unique: true,
            select: false,
            match: /^[a-f0-9]{64}$/
        },

        purpose: {
            type: String,
            enum: ["registration"],
            default: "registration"
        },

        expiresAt: {
            type: Date,
            required: true
        },

        usedAt: {
            type: Date,
            default: null
        }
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

emailVerificationSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

emailVerificationSchema.index({
    userId: 1,
    purpose: 1
});

emailVerificationSchema.methods.isExpired =
    function () {
        return this.expiresAt.getTime() <= Date.now();
    };

emailVerificationSchema.methods.isUsed =
    function () {
        return this.usedAt !== null;
    };

emailVerificationSchema.methods.isUsable =
    function () {
        return (
            !this.isExpired() &&
            !this.isUsed()
        );
    };

const EmailVerification = mongoose.model(
    "EmailVerification",
    emailVerificationSchema
);

export default EmailVerification;