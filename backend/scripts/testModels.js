import "dotenv/config";
import mongoose from "mongoose";
import assert from "node:assert/strict";
import crypto from "node:crypto";

import connectDB from "../config/db.js";

import User from "../models/user.model.js";
import College from "../models/college.model.js";
import Membership from "../models/membership.model.js";
import Invitation from "../models/invitation.model.js";

const testId = crypto.randomBytes(6).toString("hex");

const ids = {
    admin: new mongoose.Types.ObjectId(),
    student: new mongoose.Types.ObjectId(),
    student2: new mongoose.Types.ObjectId(),
    college: new mongoose.Types.ObjectId(),
    membership: new mongoose.Types.ObjectId(),
    invitation: new mongoose.Types.ObjectId()
};

const password = "DemoPassword123";


const testUser = async () => {
    console.log("\nTesting User model...");

    const admin = await User.create({
        _id: ids.admin,
        fullName: "Test Administrator",
        email: `admin-${testId}@example.edu`,
        password: password
    });

    assert.notEqual(admin.password, password);

    assert.equal(admin.password.length, 60);

    assert.equal(
        await admin.isPasswordCorrect(password),
        true
    );

    assert.equal(
        await admin.isPasswordCorrect("WrongPassword"),
        false
    );

    console.log("PASS: Password hashing and comparison");

    const storedHash = admin.password;

    admin.fullName = "Updated Administrator";

    await admin.save();

    assert.equal(admin.password, storedHash);

    console.log("PASS: No double password hashing");

    const fetchedUser = await User.findById(admin._id);

    assert.equal(fetchedUser.password, undefined);

    assert.equal(admin.toJSON().password, undefined);

    console.log("PASS: Password protection");

    await assert.rejects(
        async () => {
            await User.create({
                _id: ids.student,
                fullName: "Duplicate User",
                email: admin.email,
                password: password
            });
        },
        { code: 11000 }
    );

    console.log("PASS: Duplicate email rejected");

    assert.equal(admin.isAccountEligible(), false);

    admin.isEmailVerified = true;

    await admin.save();

    assert.equal(admin.isAccountEligible(), true);

    console.log("PASS: Account eligibility");

    await User.create({
        _id: ids.student,
        fullName: "Test Student",
        email: `student-${testId}@example.edu`,
        password: password
    });

    await User.create({
        _id: ids.student2,
        fullName: "Second Test Student",
        email: `student2-${testId}@example.edu`,
        password: password
    });

    console.log("User model tests completed");
};

const testCollege = async () => {
    console.log("\nTesting College model...");

    const college = await College.create({
        _id: ids.college,
        name: "Test Institute",
        code: `T-${testId}`,
        website: "https://example.edu",
        emailDomain: "example.edu",

        address: {
            city: "Prayagraj",
            state: "Uttar Pradesh"
        },

        createdBy: ids.admin
    });

    assert.equal(college.verificationStatus, "pending");

    assert.equal(college.isActive, false);

    assert.equal(college.isOperational(), false);

    console.log("PASS: Default college status");

    assert.equal(
        college.settings.timezone,
        "Asia/Kolkata"
    );

    assert.equal(
        college.settings.bookingApprovalRequired,
        true
    );

    console.log("PASS: Default college settings");

    await assert.rejects(
        async () => {
            await College.create({
                ...college.toObject(),
                _id: new mongoose.Types.ObjectId()
            });
        },
        { code: 11000 }
    );

    console.log("PASS: Duplicate college code rejected");

    college.verificationStatus = "verified";
    college.isActive = true;
    college.verifiedAt = new Date();

    await college.save();

    assert.equal(college.isOperational(), true);

    console.log("PASS: College operational status");

    console.log("College model tests completed");
};

const testMembership = async () => {
    console.log("\nTesting Membership model...");

    const membership = await Membership.create({
        _id: ids.membership,
        userId: ids.student,
        collegeId: ids.college,
        role: "student",
        department: "CSE",
        enrollmentNumber: "TEST001",
        graduationYear: 2029
    });

    assert.equal(membership.status, "pending");

    assert.equal(
        membership.isActiveMembership(),
        false
    );

    console.log("PASS: Default membership status");

    const invalidMembership = new Membership({
        userId: ids.student2,
        collegeId: ids.college,
        role: "student"
    });

    const validationError =
        invalidMembership.validateSync();

    assert.ok(validationError.errors.department);

    assert.ok(validationError.errors.enrollmentNumber);

    assert.ok(validationError.errors.graduationYear);

    console.log("PASS: Conditional validation");

    await assert.rejects(
        async () => {
            await Membership.create({
                userId: ids.student,
                collegeId: ids.college,
                role: "technician"
            });
        },
        { code: 11000 }
    );

    console.log("PASS: Duplicate membership rejected");

    await assert.rejects(
        async () => {
            await Membership.create({
                userId: ids.student2,
                collegeId: ids.college,
                role: "student",
                department: "CSE",
                enrollmentNumber: "TEST001",
                graduationYear: 2029
            });
        },
        { code: 11000 }
    );

    console.log("PASS: Duplicate enrollment rejected");

    membership.status = "active";
    membership.approvedBy = ids.admin;
    membership.joinedAt = new Date();

    await membership.save();

    assert.equal(membership.hasRole("student"), true);

    assert.equal(
        membership.hasRole("administrator"),
        false
    );

    console.log("PASS: Membership role checking");

    const populatedMembership =
        await Membership.findById(membership._id)
            .populate("userId", "fullName email")
            .populate("collegeId", "name code");

    assert.equal(
        populatedMembership.userId.fullName,
        "Test Student"
    );

    assert.equal(
        populatedMembership.collegeId.name,
        "Test Institute"
    );

    console.log("PASS: Mongoose populate");

    console.log("Membership model tests completed");
};

const testInvitation = async () => {
    console.log("\nTesting Invitation model...");

    const token = Invitation.generateToken();

    const tokenHash = Invitation.hashToken(token);

    assert.equal(token.length, 64);

    assert.equal(tokenHash.length, 64);

    assert.notEqual(token, tokenHash);

    console.log("PASS: Token generation and hashing");

    const invitation = await Invitation.create({
        _id: ids.invitation,
        collegeId: ids.college,
        email: `faculty-${testId}@example.edu`,
        role: "faculty",
        tokenHash: tokenHash,
        invitedBy: ids.admin,

        expiresAt: new Date(
            Date.now() + 86400000
        )
    });

    assert.equal(invitation.isExpired(), false);

    assert.equal(invitation.isUsable(), true);

    console.log("PASS: Invitation validity");

    const fetchedInvitation =
        await Invitation.findOne({
            tokenHash: Invitation.hashToken(token)
        });

    assert.ok(fetchedInvitation);

    assert.equal(
        fetchedInvitation.tokenHash,
        undefined
    );

    assert.equal(
        invitation.toJSON().tokenHash,
        undefined
    );

    console.log("PASS: Token lookup and protection");

    const invalidInvitation = new Invitation({
        role: "administrator"
    });

    assert.ok(
        invalidInvitation.validateSync().errors.role
    );

    console.log("PASS: Invitation role restrictions");

    await assert.rejects(
        async () => {
            await Invitation.create({
                collegeId: ids.college,
                email: `other-${testId}@example.edu`,
                role: "technician",
                tokenHash: tokenHash,
                invitedBy: ids.admin,
                expiresAt: new Date(
                    Date.now() + 86400000
                )
            });
        },
        { code: 11000 }
    );

    console.log("PASS: Duplicate token rejected");

    invitation.expiresAt = new Date(
        Date.now() - 1000
    );

    await invitation.save();

    assert.equal(invitation.isExpired(), true);

    assert.equal(invitation.isUsable(), false);

    console.log("PASS: Invitation expiration");

    invitation.expiresAt = new Date(
        Date.now() + 86400000
    );

    invitation.status = "accepted";

    assert.equal(invitation.isUsable(), false);

    console.log("PASS: Accepted invitation unusable");

    console.log("Invitation model tests completed");
};

const cleanup = async () => {
    await Invitation.deleteMany({
        collegeId: ids.college
    });

    await Membership.deleteMany({
        collegeId: ids.college
    });

    await College.deleteOne({
        _id: ids.college
    });

    await User.deleteMany({
        _id: {
            $in: [
                ids.admin,
                ids.student,
                ids.student2
            ]
        }
    });

    console.log("Test documents cleaned up");
};

const runTests = async () => {
    try {
        await connectDB();

        await testUser();
        await testCollege();
        await testMembership();
        await testInvitation();

        console.log("\nALL MODEL TESTS PASSED");

    } catch (error) {
        console.error(
            "\nTEST FAILED:",
            error.name,
            error.code || ""
        );

        process.exitCode = 1;

    } finally {
        try {
            if (mongoose.connection.readyState === 1) {
                await cleanup();
            }
        } catch (error) {
            console.error("Cleanup failed:", error.name);
            process.exitCode = 1;
        } finally {
            await mongoose.disconnect();
        }
    }
};

runTests();