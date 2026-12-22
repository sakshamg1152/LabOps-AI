import QRCode from "qrcode";

export const generateEquipmentQRData = async (qrToken) => {

    const scanURL = new URL(
        `/equipment/scan/${qrToken}`,
        process.env.CLIENT_URL
    ).toString();

    const qrCode = await QRCode.toDataURL(scanURL, {
        errorCorrectionLevel: "M",
        type: "image/png",
        width: 400,
        margin: 4,
        color: {
            dark: "#000000",
            light: "#FFFFFF"
        }
    });

    return {
        scanURL,
        qrCode
    };
};