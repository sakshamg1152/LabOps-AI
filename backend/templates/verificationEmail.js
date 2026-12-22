const escapeHtml = (value) => {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
};

export const verificationEmailTemplate = (
    fullName,
    verificationUrl
) => {

    const safeName = escapeHtml(fullName);
    const safeUrl = escapeHtml(verificationUrl);

    return `
        <div style="
            background:#080F1C;
            color:#F1F5F9;
            padding:30px;
            font-family:Arial,sans-serif;
            max-width:600px;
            margin:auto;
            border-radius:12px;
        ">

            <h1 style="color:#22D3EE;">
                LabOps AI
            </h1>

            <hr style="border:1px solid #334155;">

            <h2>Verify your email address</h2>

            <p>Hello ${safeName},</p>

            <p>
                Thank you for registering with LabOps AI.
                Please verify your email address to
                continue setting up your account.
            </p>

            <a href="${safeUrl}" style="
                display:inline-block;
                background:#22D3EE;
                color:#080F1C;
                padding:14px 24px;
                border-radius:8px;
                text-decoration:none;
                font-weight:bold;
            ">
                Verify Email Address
            </a>

            <p style="color:#94A3B8;">
                This link expires in 30 minutes.
            </p>

            <hr style="border:1px solid #334155;">

            <p style="color:#94A3B8;font-size:12px;">
                If you did not request this registration,
                ignore this email.
            </p>

        </div>
    `;
};