import crypto from "node:crypto";
import EmailVerification from "../models/emailVerification.model.js";
import User from "../models/user.model.js";

export const generateVerificationToken = () => {
    return crypto.randomBytes(32).toString("hex");
};

export const hashVerificationToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};


export const createEmailVerification = async (
    user,
    session
) => {

    const token = generateVerificationToken();

    const tokenHash = hashVerificationToken(token);

    const now = new Date();

    const expiresAt = new Date(
        now.getTime() + 30 * 60 * 1000
    );

    await User.updateOne(
        { _id: user._id },
        {
            $set: {
                lastVerificationEmailRequestedAt: now
            }
        },
        { session }
    );

    await EmailVerification.deleteMany(
        {
            userId: user._id,
            purpose: "registration",
            usedAt: null
        },
        { session }
    );

    const verification = new EmailVerification({
        userId: user._id,
        email: user.email,
        tokenHash,
        purpose: "registration",
        expiresAt
    });

    await verification.save({ session });

    return token;
};