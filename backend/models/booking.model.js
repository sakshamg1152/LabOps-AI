import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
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

        bookedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Membership",
            required: true
        },

        bookingType: {
            type: String,
            enum: ["individual", "full_lab"],
            required: true
        },

        seatsRequired: {
            type: Number,
            required: true,
            min: 1,
            validate: {
                validator: Number.isInteger,
                message: "Seats required must be an integer"
            }
        },

        purpose: {
            type: String,
            required: true,
            trim: true,
            minlength: 5,
            maxlength: 500
        },

        startTime: {
            type: Date,
            required: true
        },

        endTime: {
            type: Date,
            required: true
        },

        status: {
            type: String,
            enum: [
                "pending",
                "approved",
                "rejected",
                "cancelled",
                "completed"
            ],
            default: "pending"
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

        cancelledBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Membership",
            default: null
        },

        cancelledAt: {
            type: Date,
            default: null
        },

        cancellationReason: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },

        completedAt: {
            type: Date,
            default: null
        },
        bookingVersion: {
            type: Number,
            default: 0,
            min: 0
        },
    },
    {
        timestamps: true
    }
);

// Validate booking time interval

bookingSchema.pre("validate", function () {

    if (
        this.startTime &&
        this.endTime &&
        this.endTime <= this.startTime
    ) {
        this.invalidate(
            "endTime",
            "End time must be after start time"
        );
    }

    if (
        this.bookingType === "individual" &&
        this.seatsRequired !== 1
    ) {
        this.invalidate(
            "seatsRequired",
            "Individual bookings must reserve exactly one seat"
        );
    }
});

// Indexes

bookingSchema.index({
    collegeId: 1,
    laboratoryId: 1,
    status: 1,
    startTime: 1,
    endTime: 1
});

bookingSchema.index({
    collegeId: 1,
    bookedBy: 1,
    startTime: -1
});

bookingSchema.index({
    collegeId: 1,
    status: 1,
    endTime: 1
});

const Booking = mongoose.model(
    "Booking",
    bookingSchema
);

export default Booking;