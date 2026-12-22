import User from "../models/user.model.js";
import College from "../models/college.model.js";
import Membership from "../models/membership.model.js";
import Invitation from "../models/invitation.model.js";
import ApiError from "./ApiError.js";

const activateStaffMembership = async (
    user,
    membership,
    session
) => {

    const staffRoles = [
        "faculty",
        "lab_assistant",
        "technician"
    ];

    if (!staffRoles.includes(membership.role)) {
        throw new ApiError(
            400,
            "Invalid staff membership"
        );
    }

    if (
        membership.status !== "pending" ||
        !membership.invitationId ||
        !membership.userId.equals(user._id)
    ) {
        throw new ApiError(
            400,
            "Invalid staff membership"
        );
    }

        const invitation = await Invitation.findById(
        membership.invitationId
    ).session(session);

    if (
        !invitation ||
        !invitation.isUsable() ||
        invitation.email !== user.email ||
        invitation.role !== membership.role ||
        !invitation.collegeId.equals(
            membership.collegeId
        )
    ) {
        throw new ApiError(
            400,
            "Invalid or expired invitation"
        );
    }

        const college = await College.findById(
        membership.collegeId
    ).session(session);

    if (!college || !college.isOperational()) {
        throw new ApiError(
            403,
            "College is not operational"
        );
    }

    if (user.email.split("@")[1] !== college.emailDomain) {
        throw new ApiError(
            403,
            "Invalid institutional email"
        );
    }

        const inviter = await User.findById(
        invitation.invitedBy
    ).session(session);

    const inviterMembership = await Membership.findOne({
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

        const now = new Date();

    const acceptedInvitation =
        await Invitation.findOneAndUpdate(
            {
                _id: invitation._id,
                collegeId: membership.collegeId,
                email: user.email,
                role: membership.role,
                invitedBy: invitation.invitedBy,
                status: "pending",
                expiresAt: { $gt: now }
            },
            {
                $set: {
                    status: "accepted",
                    acceptedAt: now,
                    acceptedBy: user._id
                }
            },
            {
                new: true,
                session
            }
        );

    if (!acceptedInvitation) {
        throw new ApiError(
            400,
            "Invitation could not be accepted"
        );
    }

        const activeMembership =
        await Membership.findOneAndUpdate(
            {
                _id: membership._id,
                userId: user._id,
                collegeId: college._id,
                role: invitation.role,
                invitationId: invitation._id,
                status: "pending"
            },
            {
                $set: {
                    status: "active",
                    approvedBy: invitation.invitedBy,
                    joinedAt: now
                }
            },
            {
                new: true,
                session
            }
        );

    if (!activeMembership) {
        throw new ApiError(
            400,
            "Membership activation failed"
        );
    }

    return activeMembership;
};

export default activateStaffMembership;