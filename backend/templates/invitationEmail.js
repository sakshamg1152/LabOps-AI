const escapeHTML = (value) => {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
};

export const invitationEmailTemplate = ({
    collegeName,
    role,
    invitationURL
}) => {

    const safeCollegeName = escapeHTML(collegeName);
    const safeRole = escapeHTML(role);
    const safeURL = escapeHTML(invitationURL);

    return `
        <div style="
            background:#080F1C;
            color:#F1F5F9;
            padding:30px;
            font-family:Arial,sans-serif;
        ">
            <div style="
                max-width:550px;
                margin:auto;
                background:#111C2E;
                padding:30px;
                border-radius:12px;
            ">
                <h1 style="color:#22D3EE;">
                    LabOps AI
                </h1>

                <h2>You have been invited!</h2>

                <p>
                    You have been invited to join
                    <strong>${safeCollegeName}</strong>
                    on LabOps AI.
                </p>

                <p>
                    Assigned role:
                    <strong>${safeRole}</strong>
                </p>

                <p>
                    Click the button below to create
                    your staff account.
                </p>

                <a href="${safeURL}" style="
                    display:inline-block;
                    background:#22D3EE;
                    color:#080F1C;
                    padding:14px 24px;
                    text-decoration:none;
                    border-radius:8px;
                    font-weight:bold;
                ">
                    Accept Invitation
                </a>

                <p style="color:#94A3B8;">
                    This invitation is valid for 24 hours.
                </p>

                <hr style="border:1px solid #253348;" />

                <p style="color:#94A3B8;font-size:12px;">
                    If you were not expecting this invitation,
                    you can safely ignore this email.
                </p>
            </div>
        </div>
    `;
};