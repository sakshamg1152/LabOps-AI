import jwt from "jsonwebtoken";

const getJWTSecret = () => {

    const secret = process.env.JWT_SECRET;

    if (!secret || secret.length < 64) {
        throw new Error("JWT secret is missing or too short");
    }

    return secret;
};

export const generateAccessToken = (user, membership) => {

    const payload = {
        userId: user._id.toString(),
        collegeId: membership.collegeId.toString(),
        membershipId: membership._id.toString()
    };

    return jwt.sign(
        payload,
        getJWTSecret(),
        {
            algorithm: "HS256",
            expiresIn: process.env.JWT_EXPIRES_IN || "1h",
            issuer: "labops-ai",
            audience: "labops-ai-client"
        }
    );
};

export const verifyAccessToken = (token) => {

    return jwt.verify(
        token,
        getJWTSecret(),
        {
            algorithms: ["HS256"],
            issuer: "labops-ai",
            audience: "labops-ai-client"
        }
    );
};