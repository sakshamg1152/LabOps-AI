import "dotenv/config";
import mongoose from "mongoose";

import connectDB from "../config/db.js";
import College from "../models/college.model.js";
import User from "../models/user.model.js";
import Membership from "../models/membership.model.js";
import withTransaction from "../utils/withTransaction.js";

const approveCollege = async () => {

    const collegeCode = process.argv[2]?.trim().toUpperCase();

    if (!collegeCode) {
        throw new Error("College code is required");
    }

    await connectDB();

    await withTransaction(async (session) => {

        const college = await College.findOne({
            code: collegeCode
        }).session(session);

        if (!college) {
            throw new Error("College not found");
        }

        if (college.verificationStatus !== "pending") {
            throw new Error("College is not pending approval");
        }

        const administrator = await User.findById(
            college.createdBy
        ).session(session);

        if (!administrator || !administrator.isAccountEligible()) {
            throw new Error("Administrator is not eligible");
        }

        const membership = await Membership.findOne({
            userId: administrator._id,
            collegeId: college._id,
            role: "administrator",
            status: "pending"
        }).session(session);

        if (!membership) {
            throw new Error("Pending administrator membership not found");
        }

        const now = new Date();

        college.verificationStatus = "verified";
        college.isActive = true;
        college.verifiedAt = now;

        membership.status = "active";
        membership.joinedAt = now;

        await college.save({ session });
        await membership.save({ session });

    });

    console.log("College approved successfully");
    console.log("Administrator membership activated");
};

try {
    await approveCollege();
} catch (error) {
    console.error("Approval failed:", error.message);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}