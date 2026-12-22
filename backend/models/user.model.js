
import mongoose from "mongoose";
import bcrypt from "bcrypt";

const userSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: [true, "Full name is required"],
            trim: true,
            minlength: [2, "Name is too short"],
            maxlength: [100, "Name is too long"]
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: 254,
            match: [
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                "Please provide a valid email address"
            ]
        },

        password: {
            type: String,
            required: [true, "Password is required"],
            select: false,
            validate: {
                validator: function (value) {
                    if (!this.isModified("password")) {
                        return true;
                    }

                    return (
                        value.length >= 8 &&
                        Buffer.byteLength(value, "utf8") <= 72
                    );
                },
                message: "Password must have at least 8 characters and at most 72 UTF-8 bytes"
            }
        },

        isEmailVerified: {
            type: Boolean,
            default: false
        },

        isActive: {
            type: Boolean,
            default: true
        },

        lastLoginAt: {
            type: Date,
            default: null
        },
        
        lastVerificationEmailRequestedAt: {
            type: Date,
            default: null
        },
    },
    {
        timestamps: true,

        toJSON: {
            transform: (doc, ret) => {
                delete ret.password;
                return ret;
            }
        }
    }
);

userSchema.pre("save", async function () {
    if (!this.isModified("password")) {
        return;
    }

    this.password = await bcrypt.hash(
        this.password,
        12
    );
});

userSchema.methods.isPasswordCorrect =
    async function (enteredPassword) {
        return await bcrypt.compare(
            enteredPassword,
            this.password
        );
    };

userSchema.methods.isAccountEligible = function () {
    return (
        this.isActive &&
        this.isEmailVerified
    );
};

const User = mongoose.model("User", userSchema);

export default User;
