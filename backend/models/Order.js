
const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
    },

    trackingTokenHash: {
      type: String,
      default: null,
      select: false,
    },

    customer: {
      name: {
        type: String,
        required: true,
        trim: true,
      },
      phone: {
        type: String,
        required: true,
        trim: true,
      },
      address: {
        type: String,
        required: true,
        trim: true,
      },
    },

    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        name: {
          type: String,
          required: true,
        },
        image: {
          type: String,
          default: "",
        },
        price: {
          type: Number,
          required: true,
          min: 0,
        },
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
      },
    ],

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Packed",
        "Shipped",
        "Delivered",
        "Cancelled",
      ],
      default: "Pending",
    },

    cancellation: {
      requested: { type: Boolean, default: false },
      reason: { type: String, default: "" },
      requestedAt: { type: Date, default: null },
      status: {
        type: String,
        enum: ["None", "Requested", "Approved", "Rejected"],
        default: "None",
      },
      adminNote: { type: String, default: "" },
    },

    returnRequest: {
      requested: { type: Boolean, default: false },
      reason: { type: String, default: "" },
      requestedAt: { type: Date, default: null },
      status: {
        type: String,
        enum: ["None", "Requested", "Approved", "Rejected"],
        default: "None",
      },
      adminNote: { type: String, default: "" },
    },

    refund: {
      status: {
        type: String,
        enum: ["Not Applicable", "Pending", "Processing", "Completed"],
        default: "Not Applicable",
      },
      amount: { type: Number, default: 0, min: 0 },
      transactionReference: { type: String, default: "" },
      completedAt: { type: Date, default: null },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Order", orderSchema);
