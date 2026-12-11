
import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
    {
        city: {
            type: String,
            required: [true, "City is required"],
            trim: true,
            maxlength: 100
        },

        state: {
            type: String,
            required: [true, "State is required"],
            trim: true,
            maxlength: 100
        }
    },
    {
        _id: false
    }
);

const settingsSchema = new mongoose.Schema(
    {
        timezone: {
            type: String,
            default: "Asia/Kolkata"
        },

        studentBookingEnabled: {
            type: Boolean,
            default: true
        },

        bookingApprovalRequired: {
            type: Boolean,
            default: true
        }
    },
    {
        _id: false
    }
);

const collegeSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "College name is required"],
            trim: true,
            minlength: 2,
            maxlength: 200
        },

        code: {
            type: String,
            required: [true, "College code is required"],
            unique: true,
            uppercase: true,
            trim: true,
            minlength: 2,
            maxlength: 20,
            match: [
                /^[A-Z0-9-]+$/,
                "Invalid college code"
            ]
        },

        website: {
            type: String,
            required: [true, "Official website is required"],
            trim: true,
            maxlength: 2048,
            validate: {
                validator: function (value) {
                    try {
                        const url = new URL(value);

                        return (
                            url.protocol === "https:" ||
                            url.protocol === "http:"
                        ) && !url.username && !url.password;
                    } catch {
                        return false;
                    }
                },
                message: "Invalid website URL"
            }
        },

        emailDomain: {
            type: String,
            required: [true, "Email domain is required"],
            lowercase: true,
            trim: true,
            maxlength: 253,
            match: [
                /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/,
                "Invalid institutional email domain"
            ]
        },

        address: {
            type: addressSchema,
            required: true
        },

        verificationStatus: {
            type: String,
            enum: ["pending", "verified", "rejected"],
            default: "pending"
        },

        isActive: {
            type: Boolean,
            default: false
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        verifiedAt: {
            type: Date,
            default: null
        },

        settings: {
            type: settingsSchema,
            default: () => ({})
        }
    },
    {
        timestamps: true
    }
);

collegeSchema.methods.isOperational = function () {
    return (
        this.verificationStatus === "verified" &&
        this.isActive
    );
};

const College = mongoose.model("College", collegeSchema);

export default College;
