import ApiError from "./ApiError.js";

export const validateRequiredFields = (data, fields) => {
    for (const field of fields) {
        const value = data[field];

        if (
            value === undefined ||
            value === null ||
            (typeof value === "string" &&
                value.trim() === "")
        ) {
            throw new ApiError(
                400,
                `${field} is required`
            );
        }
    }
};

export const validateString = (
    value,
    fieldName,
    minLength = 1,
    maxLength = 100
) => {
    if (typeof value !== "string") {
        throw new ApiError(
            400,
            `${fieldName} must be a string`
        );
    }

    const normalizedValue = value.trim();

    if (
        normalizedValue.length < minLength ||
        normalizedValue.length > maxLength
    ) {
        throw new ApiError(
            400,
            `${fieldName} must contain ${minLength} to ${maxLength} characters`
        );
    }

    return normalizedValue;
};

export const validateEmail = (email) => {
    const normalizedEmail = validateString(
        email,
        "Email",
        3,
        254
    ).toLowerCase();

    const emailRegex =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
        throw new ApiError(
            400,
            "Invalid email address"
        );
    }

    return normalizedEmail;
};

export const validatePassword = (password) => {
    if (typeof password !== "string") {
        throw new ApiError(
            400,
            "Password must be a string"
        );
    }

    if (password.length < 8) {
        throw new ApiError(
            400,
            "Password must contain at least 8 characters"
        );
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
        throw new ApiError(
            400,
            "Password must not exceed 72 UTF-8 bytes"
        );
    }

    return password;
};

export const validateCollegeCode = (code) => {
    const normalizedCode = validateString(
        code,
        "College code",
        2,
        20
    ).toUpperCase();

    if (!/^[A-Z0-9-]+$/.test(normalizedCode)) {
        throw new ApiError(
            400,
            "Invalid college code"
        );
    }

    return normalizedCode;
};

export const validateEmailDomain = (domain) => {
    const normalizedDomain = validateString(
        domain,
        "Email domain",
        3,
        253
    ).toLowerCase();

    const domainRegex =
        /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

    if (!domainRegex.test(normalizedDomain)) {
        throw new ApiError(
            400,
            "Invalid institutional email domain"
        );
    }

    return normalizedDomain;
};

export const validateInstitutionalEmail = (
    email,
    domain
) => {
    const normalizedEmail = validateEmail(email);

    const normalizedDomain =
        validateEmailDomain(domain);

    const emailDomain =
        normalizedEmail.split("@")[1];

    if (emailDomain !== normalizedDomain) {
        throw new ApiError(
            400,
            "Email must belong to the institution"
        );
    }

    return normalizedEmail;
};

export const validateWebsite = (website) => {
    const value = validateString(
        website,
        "Website",
        1,
        2048
    );

    let url;

    try {
        url = new URL(value);
    } catch {
        throw new ApiError(400, "Invalid website URL");
    }

    if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password
    ) {
        throw new ApiError(
            400,
            "Invalid website URL"
        );
    }

    return url.href;
};

export const validateEnrollmentNumber = (value) => {
    return validateString(
        value,
        "Enrollment number",
        1,
        50
    ).toUpperCase();
};

export const validateGraduationYear = (year) => {
    if (
        typeof year === "string" &&
        /^\d{4}$/.test(year.trim())
    ) {
        year = Number(year.trim());
    }

    const currentYear = new Date().getFullYear();

    if (
        !Number.isInteger(year) ||
        year < currentYear ||
        year > currentYear + 10
    ) {
        throw new ApiError(
            400,
            "Invalid graduation year"
        );
    }

    return year;
};


export const validateInvitationToken = (token) => {
    if (
        typeof token !== "string" ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {
        throw new ApiError(
            400,
            "Invalid invitation token"
        );
    }

    return token;
};

