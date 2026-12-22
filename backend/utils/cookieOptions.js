export const getCookieOptions = () => {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/"
    };
};

export const getAccessTokenCookieOptions = () => {
    return {
        ...getCookieOptions(),
        maxAge: 60 * 60 * 1000
    };
};