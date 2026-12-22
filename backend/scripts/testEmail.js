import "dotenv/config";

import {
    verifyEmailConnection,
    sendEmail
} from "../services/email.service.js";

const testEmail = async () => {

    try {

        await verifyEmailConnection();

        console.log("PASS: SMTP connection verified");

        const result = await sendEmail({
            to: process.env.SMTP_USER,

            subject: "LabOps AI - Email Service Test",

            text: "LabOps AI email service is working.",

            html: `
                <h1>LabOps AI</h1>
                <p>Email service is working successfully.</p>
            `
        });

        if (!result.accepted?.length) {
            throw new Error("Email was not accepted");
        }

        console.log("PASS: Email accepted by SMTP server");

    } catch (error) {

        console.error(
            "Email test failed:",
            error.code || error.name
        );

        process.exitCode = 1;
    }
};

testEmail();