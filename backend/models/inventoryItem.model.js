import mongoose from "mongoose";

const inventoryItemSchema = new mongoose.Schema(
    {
        collegeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "College",
            required: true,
            index: true
        },

        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 150
        },

        sku: {
            type: String,
            required: true,
            trim: true,
            uppercase: true,
            maxlength: 50
        },

        category: {
            type: String,
            required: true,
            enum: [
                "computer_component",
                "peripheral",
                "network",
                "electrical",
                "consumable",
                "office",
                "other"
            ]
        },

        description: {
            type: String,
            trim: true,
            default: "",
            maxlength: 1000
        },

        unit: {
            type: String,
            required: true,
            enum: [
                "piece",
                "pack",
                "box",
                "meter",
                "liter",
                "kilogram",
                "other"
            ]
        },

        quantity: {
            type: Number,
            required: true,
            min: 0,
            default: 0
        },

        minimumStockLevel: {
            type: Number,
            required: true,
            min: 0,
            default: 0
        },

        storageLocation: {
            type: String,
            required: true,
            trim: true,
            maxlength: 200
        },

        manufacturer: {
            type: String,
            trim: true,
            maxlength: 100,
            default: ""
        },

        isActive: {
            type: Boolean,
            default: true
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Membership",
            required: true
        }
    },
    {
        timestamps: true
    }
);

inventoryItemSchema.index(
    { collegeId: 1, sku: 1 },
    { unique: true }
);

inventoryItemSchema.index({
    collegeId: 1,
    category: 1,
    isActive: 1
});

inventoryItemSchema.index({
    collegeId: 1,
    quantity: 1
});

const InventoryItem = mongoose.model(
    "InventoryItem",
    inventoryItemSchema
);

export default InventoryItem;