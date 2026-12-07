
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
  category: {
    type: String,
    required: true,
  },
  image: {
    type: String,
    default: "",
  },
  images: {
    type: [String],
    default: [],
  },
  features: {
    type: [String],
    default: [],
  },
    featured: {
    type: Boolean,
    default: false,
  },
  wellbeingBenefits: [
    {
      text: {
        type: String,
        required: true,
        trim: true,
      },
      sourceTitle: {
        type: String,
        default: "",
      },
      sourceUrl: {
        type: String,
        default: "",
      },
      generatedBy: {
        type: String,
       enum: ["rule", "ai", "admin"],
        default: "admin",
      },
      approved: {
        type: Boolean,
        default: false,
      },
    },
  ],
});

module.exports = mongoose.model("Product", productSchema, "products");
