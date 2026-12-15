const mongoose = require("mongoose");

const offerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 300 },
    imageUrl: { type: String, default: "" },
    discountType: {
      type: String,
      enum: ["percentage", "fixed"],
      required: true,
    },
    discountValue: { type: Number, required: true, min: 1 },
    category: { type: String, required: true, trim: true, default: "All Products" },
    ctaText: { type: String, default: "Shop Now", trim: true, maxlength: 30 },
    isActive: { type: Boolean, default: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    displayOrder: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

offerSchema.pre("validate", function () {
  if (this.discountType === "percentage" && this.discountValue > 100) {
    this.invalidate("discountValue", "Percentage discount cannot exceed 100.");
  }
  if (this.startDate && this.endDate && this.endDate <= this.startDate) {
    this.invalidate("endDate", "End date must be after start date.");
  }
});

module.exports = mongoose.model("Offer", offerSchema);
