import nodemailer from "nodemailer";
import {
    verificationEmailTemplate
} from "../templates/verificationEmail.js";
import {
    invitationEmailTemplate
} from "../templates/invitationEmail.js";

let transporter;

const getTransporter = () => {

    if (transporter) {
        return transporter;
    }

    const port = Number(process.env.SMTP_PORT || 587);

    const secure =
        process.env.SMTP_SECURE === "true";

    if (
        !process.env.SMTP_HOST ||
        !process.env.SMTP_USER ||
        !process.env.SMTP_PASS ||
        !process.env.EMAIL_FROM
    ) {
        throw new Error(
            "SMTP configuration is incomplete"
        );
    }

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("Invalid SMTP port");
    }

    transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure,

        requireTLS: !secure,

        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        },

        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 30000
    });

    return transporter;
};

export const sendEmail = async ({
    to,
    subject,
    text,
    html
}) => {

    const mailTransporter = getTransporter();

    const info = await mailTransporter.sendMail({
        from: process.env.EMAIL_FROM,
        to,
        subject,
        text,
        html
    });

    return {
        messageId: info.messageId,
        accepted: info.accepted,
        rejected: info.rejected
    };
};

export const verifyEmailConnection = async () => {

    const mailTransporter = getTransporter();

    await mailTransporter.verify();

    return true;
};

export const sendVerificationEmail = async (
    email,
    fullName,
    token
) => {

    const verificationUrl = new URL(
        "/verify-email",
        process.env.CLIENT_URL
    );

    verificationUrl.searchParams.set(
        "token",
        token
    );

    const url = verificationUrl.toString();

    return await sendEmail({
        to: email,

        subject: "Verify your LabOps AI account",

        text: `Hello ${fullName},

Verify your email using the following link:

${url}

This link expires in 30 minutes.

If you did not request this registration,
ignore this email.`,

        html: verificationEmailTemplate(
            fullName,
            url
        )
    });
};


export const sendInvitationEmail = async (
    email,
    collegeName,
    role,
    token
) => {

    const roleNames = {
        faculty: "Faculty",
        lab_assistant: "Lab Assistant",
        technician: "Technician"
    };

    const roleName = roleNames[role];

    if (!roleName) {
        throw new Error("Invalid invitation role");
    }

    const invitationURL = new URL(
        "/register",
        process.env.CLIENT_URL
    );

    invitationURL.searchParams.set("token", token);

    const html = invitationEmailTemplate({
        collegeName,
        role: roleName,
        invitationURL: invitationURL.toString()
    });

    return await sendEmail({
        to: email,
        subject: "You are invited to join LabOps AI",
        html,
        text: `You have been invited to join ${collegeName}
as ${roleName}.

Accept your invitation:
${invitationURL.toString()}

This invitation is valid for 24 hours.`
    });
};