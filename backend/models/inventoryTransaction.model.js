import mongoose from "mongoose";

const inventoryTransactionSchema = new mongoose.Schema(
    {
        collegeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "College",
            required: true,
            index: true
        },

        inventoryItemId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "InventoryItem",
            required: true,
            index: true
        },

        type: {
            type: String,
            required: true,
            enum: [
                "stock_in",
                "stock_out",
                "adjustment"
            ]
        },

        quantity: {
            type: Number,
            required: true,
            min: 0
        },

        previousQuantity: {
            type: Number,
            required: true,
            min: 0
        },

        newQuantity: {
            type: Number,
            required: true,
            min: 0
        },

        reason: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        },

        referenceType: {
            type: String,
            enum: [
                "manual",
                "procurement",
                "maintenance",
                "other"
            ],
            default: "manual"
        },

        referenceId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null
        },

        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Membership",
            required: true
        }
    },
    {
        timestamps: true
    }
);

inventoryTransactionSchema.index({
    collegeId: 1,
    inventoryItemId: 1,
    createdAt: -1
});

inventoryTransactionSchema.index({
    collegeId: 1,
    type: 1,
    createdAt: -1
});

const InventoryTransaction = mongoose.model(
    "InventoryTransaction",
    inventoryTransactionSchema
);

export default InventoryTransaction;