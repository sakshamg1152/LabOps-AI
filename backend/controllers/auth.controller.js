import User from "../models/user.model.js";
import College from "../models/college.model.js";
import Membership from "../models/membership.model.js";
import Invitation from "../models/invitation.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import withTransaction from "../utils/withTransaction.js";
import EmailVerification from "../models/emailVerification.model.js";
import {
    createEmailVerification,
    hashVerificationToken
} from "../utils/verificationToken.js";
import {
    sendVerificationEmail
} from "../services/email.service.js";

import activateStaffMembership from "../utils/activateStaffMembership.js";
import { generateAccessToken } from "../utils/jwt.js";
import {
    getCookieOptions,
    getAccessTokenCookieOptions
} from "../utils/cookieOptions.js";
import {
    validateRequiredFields,
    validateString,
    validateEmail,
    validatePassword,
    validateCollegeCode,
    validateEmailDomain,
    validateInstitutionalEmail,
    validateWebsite,
    validateEnrollmentNumber,
    validateGraduationYear,
    validateInvitationToken
} from "../utils/authValidation.js";

export const registerAdmin = asyncHandler(
    async (req, res) => {

        const data = req.body;

        if (
            !data ||
            typeof data !== "object" ||
            Array.isArray(data)
        ) {
            throw new ApiError(
                400,
                "Invalid request body"
            );
        }

        validateRequiredFields(data, [
            "fullName",
            "email",
            "password",
            "designation",
            "collegeName",
            "collegeCode",
            "website",
            "emailDomain",
            "city",
            "state"
        ]);

        const fullName = validateString(
            data.fullName, "Full name", 2, 100
        );

        const email = validateEmail(data.email);

        const password = validatePassword(
            data.password
        );

        const designation = validateString(
            data.designation, "Designation", 1, 100
        );

        const collegeName = validateString(
            data.collegeName, "College name", 2, 200
        );

        const collegeCode = validateCollegeCode(
            data.collegeCode
        );

        const website = validateWebsite(
            data.website
        );

        const emailDomain = validateEmailDomain(
            data.emailDomain
        );

        const city = validateString(
            data.city, "City", 1, 100
        );

        const state = validateString(
            data.state, "State", 1, 100
        );

        validateInstitutionalEmail(
            email,
            emailDomain
        );

        const existingUser = await User.exists({
            email
        });

        if (existingUser) {
            throw new ApiError(
                409,
                "Registration could not be completed"
            );
        }

        const existingCollege = await College.exists({
            code: collegeCode
        });

        if (existingCollege) {
            throw new ApiError(
                409,
                "College code is already registered"
            );
        }

        const result = await withTransaction(
            async (session) => {

                const user = new User({
                    fullName,
                    email,
                    password
                });

                await user.save({ session });

                const college = new College({
                    name: collegeName,
                    code: collegeCode,
                    website,
                    emailDomain,

                    address: {
                        city,
                        state
                    },

                    createdBy: user._id
                });

                await college.save({ session });

                const membership = new Membership({
                    userId: user._id,
                    collegeId: college._id,
                    role: "administrator",
                    designation,
                    status: "pending"
                });

                await membership.save({ session });

                const verificationToken =
                    await createEmailVerification(user, session);

                return {
                    user,
                    college,
                    membership,
                    verificationToken
                };
            }
        );

        let verificationEmailSent = false;

        try {

            const emailResult = await sendVerificationEmail(
                result.user.email,
                result.user.fullName,
                result.verificationToken
            );

            verificationEmailSent =
                emailResult.accepted?.length > 0;

        } catch (error) {

            console.error(
                "Verification email failed:",
                error.code || error.name
            );
        }

        return res.status(201).json(
            new ApiResponse(
                201,
                {
                    userId: result.user._id,
                    collegeId: result.college._id,
                    membershipId: result.membership._id,
                    role: result.membership.role,
                    membershipStatus: result.membership.status,
                    collegeVerificationStatus:
                        result.college.verificationStatus,
                    emailVerificationRequired: true,
                    verificationEmailSent
                },
                "Registration successful. Verification required."
            )
        );

    }
);



export const registerStudent = asyncHandler(
    async (req, res) => {

        const data = req.body;

        if (
            !data ||
            typeof data !== "object" ||
            Array.isArray(data)
        ) {
            throw new ApiError(
                400,
                "Invalid request body"
            );
        }

        validateRequiredFields(data, [
            "fullName",
            "email",
            "password",
            "collegeCode",
            "department",
            "enrollmentNumber",
            "graduationYear"
        ]);

        const fullName = validateString(
            data.fullName, "Full name", 2, 100
        );

        const email = validateEmail(data.email);

        const password = validatePassword(
            data.password
        );

        const collegeCode = validateCollegeCode(
            data.collegeCode
        );

        const department = validateString(
            data.department, "Department", 1, 100
        );

        const enrollmentNumber =
            validateEnrollmentNumber(
                data.enrollmentNumber
            );

        const graduationYear =
            validateGraduationYear(
                data.graduationYear
            );

                const college = await College.findOne({
            code: collegeCode
        });

        if (!college) {
            throw new ApiError(
                404,
                "College not found"
            );
        }

        if (!college.isOperational()) {
            throw new ApiError(
                403,
                "College is not accepting registrations"
            );
        }

        validateInstitutionalEmail(
            email,
            college.emailDomain
        );

                const existingUser = await User.exists({
            email
        });

        if (existingUser) {
            throw new ApiError(
                409,
                "Registration could not be completed"
            );
        }

        const existingEnrollment =
            await Membership.exists({
                collegeId: college._id,
                enrollmentNumber,
                role: "student"
            });

        if (existingEnrollment) {
            throw new ApiError(
                409,
                "Enrollment number is already registered"
            );
        }

                const result = await withTransaction(
            async (session) => {

                const currentCollege =
                    await College.findById(
                        college._id
                    ).session(session);

                if (
                    !currentCollege ||
                    !currentCollege.isOperational()
                ) {
                    throw new ApiError(
                        403,
                        "College is not accepting registrations"
                    );
                }

                validateInstitutionalEmail(
                    email,
                    currentCollege.emailDomain
                );

                const user = new User({
                    fullName,
                    email,
                    password
                });

                await user.save({ session });

                const membership = new Membership({
                    userId: user._id,
                    collegeId: currentCollege._id,
                    role: "student",
                    department,
                    enrollmentNumber,
                    graduationYear,
                    status: "pending"
                });

                await membership.save({ session });

                const verificationToken =
                    await createEmailVerification(user, session);

                return {
                    user,
                    membership,
                    verificationToken
                };
            }
        );

        let verificationEmailSent = false;

try {

    const emailResult = await sendVerificationEmail(
        result.user.email,
        result.user.fullName,
        result.verificationToken
    );

    verificationEmailSent =
        emailResult.accepted?.length > 0;

} catch (error) {

    console.error(
        "Verification email failed:",
        error.code || error.name
    );
}

                return res.status(201).json(
            new ApiResponse(
                201,
                {
                    userId: result.user._id,
                    collegeId: result.membership.collegeId,
                    membershipId: result.membership._id,
                    role: result.membership.role,
                    membershipStatus:
                        result.membership.status,
                    emailVerificationRequired: true,
                    approvalRequired: true,
                    verificationEmailSent
                },
                "Registration successful. Email verification and administrator approval required."
            )
        );

    }
);


export const registerStaff = asyncHandler(
    async (req, res) => {

        const data = req.body;

        if (
            !data ||
            typeof data !== "object" ||
            Array.isArray(data)
        ) {
            throw new ApiError(
                400,
                "Invalid request body"
            );
        }

        validateRequiredFields(data, [
            "fullName",
            "email",
            "password",
            "token"
        ]);

        const fullName = validateString(
            data.fullName, "Full name", 2, 100
        );

        const email = validateEmail(data.email);

        const password = validatePassword(
            data.password
        );

        const token = validateInvitationToken(
            data.token
        );

        const tokenHash = Invitation.hashToken(token);

                const existingUser = await User.exists({
            email
        });

        if (existingUser) {
            throw new ApiError(
                409,
                "Registration could not be completed"
            );
        }

        const result = await withTransaction(
            async (session) => {

                const invitation =
                    await Invitation.findOne({
                        tokenHash
                    }).session(session);

                if (
                    !invitation ||
                    !invitation.isUsable()
                ) {
                    throw new ApiError(
                        400,
                        "Invalid or expired invitation"
                    );
                }

                if (invitation.email !== email) {
                    throw new ApiError(
                        400,
                        "Invalid or expired invitation"
                    );
                }

                                const college = await College.findById(
                    invitation.collegeId
                ).session(session);

                if (
                    !college ||
                    !college.isOperational()
                ) {
                    throw new ApiError(
                        403,
                        "College is not accepting registrations"
                    );
                }

                validateInstitutionalEmail(
                    email,
                    college.emailDomain
                );

                const inviter = await User.findById(
                    invitation.invitedBy
                ).session(session);

                const inviterMembership =
                    await Membership.findOne({
                        userId: invitation.invitedBy,
                        collegeId: college._id,
                        role: "administrator",
                        status: "active"
                    }).session(session);

                if (
                    !inviter ||
                    !inviter.isAccountEligible() ||
                    !inviterMembership
                ) {
                    throw new ApiError(
                        403,
                        "Invitation is no longer authorized"
                    );
                }

                                const user = new User({
                    fullName,
                    email,
                    password
                });

                await user.save({ session });

                const membership = new Membership({
                    userId: user._id,
                    collegeId: college._id,
                    role: invitation.role,
                    invitationId: invitation._id,
                    status: "pending"
                });

                await membership.save({ session });

                const verificationToken =
                    await createEmailVerification(user, session);

                return {
                    user,
                    membership,
                    verificationToken
                };
            }
        );

        let verificationEmailSent = false;

try {

    const emailResult = await sendVerificationEmail(
        result.user.email,
        result.user.fullName,
        result.verificationToken
    );

    verificationEmailSent =
        emailResult.accepted?.length > 0;

} catch (error) {

    console.error(
        "Verification email failed:",
        error.code || error.name
    );
}

                return res.status(201).json(
            new ApiResponse(
                201,
                {
                    userId: result.user._id,
                    collegeId: result.membership.collegeId,
                    membershipId: result.membership._id,
                    role: result.membership.role,
                    membershipStatus:
                        result.membership.status,
                    emailVerificationRequired: true,
                    verificationEmailSent
                },
                "Registration successful. Email verification required."
            )
        );

    }
);


export const verifyEmail = asyncHandler(async (req, res) => {

    if (
        !req.body ||
        typeof req.body !== "object" ||
        Array.isArray(req.body)
    ) {
        throw new ApiError(400, "Invalid request body");
    }

    validateRequiredFields(req.body, [
        "token",
        "password"
    ]);

    const { token, password } = req.body;

    if (
        typeof token !== "string" ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {
        throw new ApiError(400, "Invalid verification token");
    }

    validatePassword(password);

        const tokenHash = hashVerificationToken(token);

    const verification = await EmailVerification.findOne({
        tokenHash,
        purpose: "registration"
    });

    if (!verification || !verification.isUsable()) {
        throw new ApiError(
            400,
            "Invalid or expired verification token"
        );
    }

        const user = await User.findById(
        verification.userId
    ).select("+password");

    if (
        !user ||
        !user.isActive ||
        user.isEmailVerified ||
        user.email !== verification.email
    ) {
        throw new ApiError(
            400,
            "Email verification could not be completed"
        );
    }

    const isPasswordCorrect =
        await user.isPasswordCorrect(password);

    if (!isPasswordCorrect) {
        throw new ApiError(
            400,
            "Email verification could not be completed"
        );
    }

        const result = await withTransaction(async (session) => {

        const now = new Date();

        const consumedVerification =
            await EmailVerification.findOneAndUpdate(
                {
                    _id: verification._id,
                    userId: user._id,
                    email: user.email,
                    tokenHash,
                    purpose: "registration",
                    usedAt: null,
                    expiresAt: { $gt: now }
                },
                {
                    $set: {
                        usedAt: now
                    }
                },
                {
                    new: true,
                    session
                }
            );

        if (!consumedVerification) {
            throw new ApiError(
                400,
                "Invalid or expired verification token"
            );
        }

        const verifiedUser = await User.findOneAndUpdate(
            {
                _id: user._id,
                email: verification.email,
                password: user.password,
                isActive: true,
                isEmailVerified: false
            },
            {
                $set: {
                    isEmailVerified: true
                }
            },
            {
                new: true,
                session
            }
        );

        if (!verifiedUser) {
            throw new ApiError(
                400,
                "Email verification could not be completed"
            );
        }

        const memberships = await Membership.find({
    userId: verifiedUser._id
}).session(session);

if (
    memberships.length !== 1 ||
    memberships[0].status !== "pending"
) {
    throw new ApiError(
        400,
        "Invalid registration membership"
    );
}

let membership = memberships[0];

const staffRoles = [
    "faculty",
    "lab_assistant",
    "technician"
];

if (staffRoles.includes(membership.role)) {

    membership = await activateStaffMembership(
        verifiedUser,
        membership,
        session
    );

}

        return {
            userId: verifiedUser._id,
            isEmailVerified: verifiedUser.isEmailVerified,
            collegeId: membership.collegeId,
            membershipId: membership._id,
            role: membership.role,
            membershipStatus: membership.status,
            approvalRequired: membership.status === "pending"
        };
    });

        return res.status(200).json(
        new ApiResponse(
            200,
            result,
            "Email verified successfully"
        )
    );

});

export const resendVerification = asyncHandler(
    async (req, res) => {

        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            throw new ApiError(
                400,
                "Invalid request body"
            );
        }

        validateRequiredFields(req.body, [
            "email"
        ]);

        const email = validateEmail(req.body.email);

        const genericMessage =
            "If your account is eligible, a verification email will be sent.";

                const result = await withTransaction(
            async (session) => {

                const now = new Date();

                const cooldownTime = new Date(
                    now.getTime() - 60 * 1000
                );

                const user = await User.findOneAndUpdate(
                    {
                        email,
                        isActive: true,
                        isEmailVerified: false,

                        $or: [
                            {
                                lastVerificationEmailRequestedAt: null
                            },
                            {
                                lastVerificationEmailRequestedAt: {
                                    $lte: cooldownTime
                                }
                            }
                        ]
                    },
                    {
                        $set: {
                            lastVerificationEmailRequestedAt: now
                        }
                    },
                    {
                        new: true,
                        session
                    }
                );

                if (!user) {
                    return null;
                }

                const token =
                    await createEmailVerification(
                        user,
                        session
                    );

                return {
                    email: user.email,
                    fullName: user.fullName,
                    token
                };
            }
        );

                if (result) {

            try {

                await sendVerificationEmail(
                    result.email,
                    result.fullName,
                    result.token
                );

            } catch (error) {

                console.error(
                    "Resend verification failed:",
                    error.code || error.name
                );

            }
        }
                return res.status(200).json(
            new ApiResponse(
                200,
                null,
                genericMessage
            )
        );

    }
);


export const login = asyncHandler(async (req, res) => {

    if (
        !req.body ||
        typeof req.body !== "object" ||
        Array.isArray(req.body)
    ) {
        throw new ApiError(400, "Invalid request body");
    }

    validateRequiredFields(req.body, [
        "email",
        "password"
    ]);

    const email = validateEmail(req.body.email);

    const password = validatePassword(req.body.password);

    const user = await User.findOne({
        email
    }).select("+password");

    if (!user) {
        throw new ApiError(401, "Invalid email or password");
    }

    const isPasswordCorrect =
        await user.isPasswordCorrect(password);

    if (!isPasswordCorrect) {
        throw new ApiError(401, "Invalid email or password");
    }

        if (!user.isActive) {
        throw new ApiError(
            403,
            "Your account has been disabled"
        );
    }

    if (!user.isEmailVerified) {
        throw new ApiError(
            403,
            "Please verify your email before logging in"
        );
    }

        const memberships = await Membership.find({
        userId: user._id
    });

    if (memberships.length === 0) {
        throw new ApiError(
            403,
            "No college membership found"
        );
    }

    if (memberships.length > 1) {
        throw new ApiError(
            409,
            "College selection is required"
        );
    }

    const membership = memberships[0];

    if (membership.status === "pending") {
        throw new ApiError(
            403,
            "Your membership is awaiting approval"
        );
    }

    if (membership.status !== "active") {
        throw new ApiError(
            403,
            "Your membership is not active"
        );
    }

        const college = await College.findById(
        membership.collegeId
    );

    if (!college || !college.isOperational()) {
        throw new ApiError(
            403,
            "Your college is not currently operational"
        );
    }

        const accessToken = generateAccessToken(
        user,
        membership
    );

    const lastLoginAt = new Date();

    await User.updateOne(
        { _id: user._id },
        {
            $set: {
                lastLoginAt
            }
        }
    );

    const cookieOptions = getAccessTokenCookieOptions();

    return res
        .status(200)
        .cookie("accessToken", accessToken, cookieOptions)
        .json(
            new ApiResponse(
                200,
                {
                    user: {
                        _id: user._id,
                        fullName: user.fullName,
                        email: user.email,
                        isEmailVerified: user.isEmailVerified
                    },
                    membership: {
                        _id: membership._id,
                        role: membership.role,
                        status: membership.status
                    },
                    college: {
                        _id: college._id,
                        name: college.name,
                        code: college.code
                    }
                },
                "Login successful"
            )
        );
});


export const logout = asyncHandler(async (req, res) => {

    return res
        .status(200)
        .clearCookie("accessToken", getCookieOptions())
        .json(
            new ApiResponse(
                200,
                null,
                "Logout successful"
            )
        );
});

export const getCurrentUser = asyncHandler(
    async (req, res) => {

        const { user, membership, college } = req;

        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    user: {
                        _id: user._id,
                        fullName: user.fullName,
                        email: user.email,
                        isEmailVerified: user.isEmailVerified
                    },
                    membership: {
                        _id: membership._id,
                        role: membership.role,
                        status: membership.status
                    },
                    college: {
                        _id: college._id,
                        name: college.name,
                        code: college.code
                    }
                },
                "Current user fetched successfully"
            )
        );
    }
);

