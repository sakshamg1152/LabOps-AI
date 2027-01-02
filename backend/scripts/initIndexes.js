
import "dotenv/config";
import mongoose from "mongoose";

import connectDB from "../config/db.js";

import User from "../models/user.model.js";
import College from "../models/college.model.js";
import Membership from "../models/membership.model.js";
import Invitation from "../models/invitation.model.js";
import EmailVerification from "../models/emailVerification.model.js";
import Laboratory from "../models/laboratory.model.js";
import Equipment from "../models/equipment.model.js";
import FaultReport from "../models/faultReport.model.js";
import Booking from "../models/booking.model.js";
import Inspection from "../models/inspection.model.js";
import MaintenanceTask from "../models/maintenanceTask.model.js";
import InventoryItem from "../models/inventoryItem.model.js";
import InventoryTransaction from "../models/inventoryTransaction.model.js";
import SparePartRequest from "../models/sparePartRequest.model.js";

const initializeIndexes = async () => {
    try {
        await connectDB();

        const models = [
            User,
            College,
            Membership,
            Invitation,
            EmailVerification,
            Laboratory,
            Equipment,
            FaultReport,
            Booking,
            Inspection,
            MaintenanceTask,
            InventoryItem,
            InventoryTransaction,
            SparePartRequest
        ];

        for (const model of models) {
            await model.createCollection();

            await model.createIndexes();

            console.log(
                `Indexes created for ${model.modelName}`
            );

            const indexes =
                await model.collection.indexes();

            console.table(
                indexes.map((index) => ({
                    name: index.name,
                    fields: JSON.stringify(index.key),
                    unique: index.unique || false
                }))
            );
        }

        console.log("All indexes initialized successfully");

    } catch (error) {
        console.error(
            "Index initialization failed:",
            error.name,
            error.code || ""
        );

        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
    }
};

initializeIndexes();