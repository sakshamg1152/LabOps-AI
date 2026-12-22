
import "dotenv/config";
import mongoose from "mongoose";
import assert from "node:assert/strict";

import connectDB from "../config/db.js";
import withTransaction from "../utils/withTransaction.js";
import User from "../models/user.model.js";

const committedId = new mongoose.Types.ObjectId();
const rollbackId = new mongoose.Types.ObjectId();

const testTransactions = async () => {

    try {
        await connectDB();

        // Test 1: Successful transaction

        await withTransaction(async (session) => {

            const user = new User({
                _id: committedId,
                fullName: "Transaction Test User",
                email: `${committedId}@example.invalid`,
                password: "DemoPassword123"
            });

            await user.save({ session });
        });

        const committedUser =
            await User.findById(committedId);

        assert.ok(committedUser);

        console.log("PASS: Transaction committed");


        // Test 2: Failed transaction

        await assert.rejects(
            async () => {

                await withTransaction(async (session) => {

                    const user = new User({
                        _id: rollbackId,
                        fullName: "Rollback Test User",
                        email: `${rollbackId}@example.invalid`,
                        password: "DemoPassword123"
                    });

                    await user.save({ session });

                    throw new Error("Intentional failure");
                });

            },
            /Intentional failure/
        );

        const rollbackUser =
            await User.findById(rollbackId);

        assert.equal(rollbackUser, null);

        console.log("PASS: Transaction rolled back");

        console.log("ALL TRANSACTION TESTS PASSED");

    } catch (error) {

        console.error("Test failed:", error.name);
        process.exitCode = 1;

    } finally {

        try {
            if (mongoose.connection.readyState === 1) {
                await User.deleteMany({
                    _id: {
                        $in: [committedId, rollbackId]
                    }
                });

                console.log("Test documents cleaned up");
            }
        } catch (error) {
            console.error("Cleanup failed:", error.name);
            process.exitCode = 1;
        } finally {
            await mongoose.disconnect();
        }
    }
};

testTransactions();
