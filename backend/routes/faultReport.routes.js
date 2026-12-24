import express from "express";

import {
    createFaultReport,
    getMyFaultReports,
    getLaboratoryFaultReports,
    getLaboratoryFaultReportDetails,
    verifyFaultReport,
    rejectFaultReport,
    resolveFaultReport
} from "../controllers/faultReport.controller.js";

import {
    verifyJWT
} from "../middleware/auth.middleware.js";

import {
    authorizeRoles
} from "../middleware/role.middleware.js";

import {
    verifyLaboratoryAccess
} from "../middleware/laboratoryAccess.middleware.js";

const router = express.Router();

router.use(verifyJWT);


// Common fault reporting routes

router.post(
    "/",
    authorizeRoles("student", "faculty", "lab_assistant"),
    createFaultReport
);

router.get(
    "/my-reports",
    authorizeRoles("student", "faculty", "lab_assistant"),
    getMyFaultReports
);


// Lab assistant fault management routes

router.get(
    "/laboratories/:laboratoryId",
    authorizeRoles("lab_assistant"),
    verifyLaboratoryAccess,
    getLaboratoryFaultReports
);

router.get(
    "/laboratories/:laboratoryId/:faultReportId",
    authorizeRoles("lab_assistant"),
    verifyLaboratoryAccess,
    getLaboratoryFaultReportDetails
);

router.patch(
    "/laboratories/:laboratoryId/:faultReportId/verify",
    authorizeRoles("lab_assistant"),
    verifyLaboratoryAccess,
    verifyFaultReport
);

router.patch(
    "/laboratories/:laboratoryId/:faultReportId/reject",
    authorizeRoles("lab_assistant"),
    verifyLaboratoryAccess,
    rejectFaultReport
);

router.patch(
    "/laboratories/:laboratoryId/:faultReportId/resolve",
    authorizeRoles("lab_assistant"),
    verifyLaboratoryAccess,
    resolveFaultReport
);

export default router;