require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cloudinary = require("./cloudinary");
const multer = require("multer");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const Product = require("./models/Product");
const Order = require("./models/Order");
const Admin = require("./models/Admin");
const Customer = require("./models/Customer");
const Review = require("./models/Review");
const Contact = require("./models/Contact");
const Offer = require("./models/Offer");
const verifyCustomer = require("./middleware/customerAuth");
const verifyAdmin = require("./middleware/auth");

const app = express();

// CORS configuration
const allowedOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "https://ergospace-frontend.vercel.app",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
   allowedHeaders: [
  "Content-Type",
  "Authorization",
  "X-Order-Tracking-Token",
],
  })
);

app.use(express.json({ limit: "20kb" }));

// Image upload configuration
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    if (file.mimetype.startsWith("image/")) {
      callback(null, true);
    } else {
      callback(new Error("Only image files are allowed."));
    }
  },
});

// Home route
app.get("/", (req, res) => {
  res.send("ErgoSpace API is running!");
});

// Get all products
app.get("/api/products", async (req, res) => {
  try {
    const products = await Product.find();

    res.status(200).json(products);
  } catch (error) {
    console.error("Get products error:", error.message);

    res.status(500).json({
      message: "Unable to load products.",
    });
  }
});

// Offers: public active offers and admin-only management
app.get("/api/offers", async (req, res) => {
  try {
    const now = new Date();
    const offers = await Offer.find({
      isActive: true,
      startDate: { $lte: now },
      endDate: { $gte: now },
    }).sort({ displayOrder: 1, createdAt: -1 }).lean();

    res.set("Cache-Control", "no-store");
    return res.status(200).json({ count: offers.length, offers });
  } catch (error) {
    console.error("Fetch active offers error:", error.message);
    return res.status(500).json({ message: "Unable to load offers." });
  }
});

app.get("/api/admin/offers", verifyAdmin, async (req, res) => {
  try {
    const offers = await Offer.find().sort({ createdAt: -1 }).lean();
    return res.status(200).json({ count: offers.length, offers });
  } catch (error) {
    console.error("Admin fetch offers error:", error.message);
    return res.status(500).json({ message: "Unable to load offers." });
  }
});

app.post("/api/admin/offers", verifyAdmin, async (req, res) => {
  try {
    const {
      title, description, imageUrl, discountType, discountValue,
      category, ctaText, isActive, startDate, endDate, displayOrder,
    } = req.body;

    if (
      typeof title !== "string" || !title.trim() ||
      typeof description !== "string" || !description.trim() ||
      !["percentage", "fixed"].includes(discountType) ||
      !Number.isFinite(discountValue) || discountValue <= 0 ||
      typeof category !== "string" || !category.trim() ||
      !startDate || !endDate ||
      (isActive !== undefined && typeof isActive !== "boolean")
    ) {
      return res.status(400).json({ message: "Please provide valid offer details." });
    }

    const offer = await Offer.create({
      title, description, imageUrl, discountType, discountValue,
      category, ctaText, isActive, startDate, endDate, displayOrder,
    });

    return res.status(201).json({ message: "Offer created successfully.", offer });
  } catch (error) {
    console.error("Create offer error:", error.message);
    return res.status(400).json({ message: error.message || "Unable to create offer." });
  }
});

app.put("/api/admin/offers/:id", verifyAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid offer ID." });
    }

    const allowedFields = [
      "title", "description", "imageUrl", "discountType", "discountValue",
      "category", "ctaText", "isActive", "startDate", "endDate", "displayOrder",
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (
      updates.discountType !== undefined &&
      !["percentage", "fixed"].includes(updates.discountType)
    ) {
      return res.status(400).json({ message: "Invalid discount type." });
    }
    if (
      updates.discountValue !== undefined &&
      (!Number.isFinite(updates.discountValue) || updates.discountValue <= 0)
    ) {
      return res.status(400).json({ message: "Invalid discount value." });
    }
    const existingOffer = await Offer.findById(req.params.id);
    if (!existingOffer) {
      return res.status(404).json({ message: "Offer not found." });
    }

    const effectiveDiscountType = updates.discountType ?? existingOffer.discountType;
    const effectiveDiscountValue = updates.discountValue ?? existingOffer.discountValue;

    if (
      effectiveDiscountType === "percentage" &&
      effectiveDiscountValue > 100
    ) {
      return res.status(400).json({ message: "Percentage discount cannot exceed 100." });
    }

    if (
      (updates.startDate !== undefined && !updates.startDate) ||
      (updates.endDate !== undefined && !updates.endDate)
    ) {
      return res.status(400).json({ message: "Valid start and end dates are required." });
    }

    const effectiveStartDate = new Date(
      updates.startDate !== undefined ? updates.startDate : existingOffer.startDate
    );
    const effectiveEndDate = new Date(
      updates.endDate !== undefined ? updates.endDate : existingOffer.endDate
    );

    if (
      Number.isNaN(effectiveStartDate.getTime()) ||
      Number.isNaN(effectiveEndDate.getTime()) ||
      effectiveEndDate <= effectiveStartDate
    ) {
      return res.status(400).json({ message: "End date must be after start date, and both dates must be valid." });
    }

    const offer = await Offer.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!offer) return res.status(404).json({ message: "Offer not found." });
    return res.status(200).json({ message: "Offer updated successfully.", offer });
  } catch (error) {
    console.error("Update offer error:", error.message);
    return res.status(400).json({ message: error.message || "Unable to update offer." });
  }
});

app.patch("/api/admin/offers/:id/status", verifyAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id) ||
        typeof req.body.isActive !== "boolean") {
      return res.status(400).json({ message: "Invalid offer status request." });
    }

    const offer = await Offer.findByIdAndUpdate(
      req.params.id,
      { $set: { isActive: req.body.isActive } },
      { new: true, runValidators: true }
    );

    if (!offer) return res.status(404).json({ message: "Offer not found." });
    return res.status(200).json({ message: "Offer status updated.", offer });
  } catch (error) {
    console.error("Offer status update error:", error.message);
    return res.status(400).json({ message: "Unable to update offer status." });
  }
});

app.delete("/api/admin/offers/:id", verifyAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid offer ID." });
    }

    const offer = await Offer.findByIdAndDelete(req.params.id);
    if (!offer) return res.status(404).json({ message: "Offer not found." });
    return res.status(200).json({ message: "Offer deleted successfully." });
  } catch (error) {
    console.error("Delete offer error:", error.message);
    return res.status(500).json({ message: "Unable to delete offer." });
  }
});

// Get a single product by ID
app.get("/api/products/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    const product = await Product.findById(id).lean();

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return res.status(200).json(product);
  } catch (error) {
    console.error("Get single product error:", error.message);

    return res.status(500).json({
      message: "Unable to load product.",
    });
  }
});


// Get reviews for a product
app.get("/api/products/:id/reviews", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const productExists = await Product.exists({ _id: id });

    if (!productExists) {
      return res.status(404).json({ message: "Product not found." });
    }

    const reviews = await Review.find({ product: id })
      .sort({ createdAt: -1 })
      .lean();

    const totalReviews = reviews.length;
    const averageRating = totalReviews
      ? Number((reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews).toFixed(1))
      : 0;

    return res.status(200).json({ reviews, totalReviews, averageRating });
  } catch (error) {
    console.error("Get product reviews error:", error.message);
    return res.status(500).json({ message: "Unable to load reviews." });
  }
});

// Submit a product review (customer login required)
app.post("/api/products/:id/reviews", verifyCustomer, async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const productExists = await Product.exists({ _id: id });

    if (!productExists) {
      return res.status(404).json({ message: "Product not found." });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be a whole number between 1 and 5." });
    }

    if (typeof comment !== "string" || comment.trim().length < 5 || comment.trim().length > 1000) {
      return res.status(400).json({ message: "Review must contain between 5 and 1000 characters." });
    }

    const customer = await Customer.findById(req.customer.id);

    if (!customer) {
      return res.status(401).json({ message: "Customer account not found. Please log in again." });
    }

    const review = await Review.create({
      product: id,
      customer: customer._id,
      customerName: customer.name,
      rating,
      comment: comment.trim(),
    });

    return res.status(201).json({
      message: "Review submitted successfully.",
      review,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "You have already reviewed this product." });
    }

    console.error("Submit product review error:", error.message);
    return res.status(500).json({ message: "Unable to submit review." });
  }
});
// Submit a contact enquiry
app.post("/api/contact", async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 80
    ) {
      return res.status(400).json({ message: "Enter a valid name." });
    }

    if (
      typeof email !== "string" ||
      email.trim().length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }

    if (
      phone !== undefined &&
      phone !== "" &&
      (typeof phone !== "string" || !/^\d{10}$/.test(phone))
    ) {
      return res.status(400).json({ message: "Enter a valid 10-digit phone number." });
    }

    if (
      typeof subject !== "string" ||
      subject.trim().length < 3 ||
      subject.trim().length > 120
    ) {
      return res.status(400).json({ message: "Subject must contain 3 to 120 characters." });
    }

    if (
      typeof message !== "string" ||
      message.trim().length < 10 ||
      message.trim().length > 2000
    ) {
      return res.status(400).json({ message: "Message must contain 10 to 2000 characters." });
    }

    const enquiry = await Contact.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone || "",
      subject: subject.trim(),
      message: message.trim(),
    });

    return res.status(201).json({
      message: "Your enquiry has been submitted successfully.",
      enquiryId: enquiry._id,
    });
  } catch (error) {
    console.error("Contact enquiry error:", error.message);
    return res.status(500).json({
      message: "Unable to submit your enquiry. Please try again.",
    });
  }
});

// Get all customer enquiries (Admin only)
app.get("/api/admin/contacts", verifyAdmin, async (req, res) => {
  try {
    const enquiries = await Contact.find()
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    return res.status(200).json({
      count: enquiries.length,
      enquiries,
    });
  } catch (error) {
    console.error("Fetch contacts error:", error.message);
    return res.status(500).json({
      message: "Unable to fetch contact enquiries.",
    });
  }
});

// Get one customer enquiry (Admin only)
app.get("/api/admin/contacts/:id", verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid enquiry ID." });
    }

    const enquiry = await Contact.findById(id).lean();

    if (!enquiry) {
      return res.status(404).json({ message: "Enquiry not found." });
    }

    return res.status(200).json({ enquiry });
  } catch (error) {
    console.error("Fetch contact error:", error.message);
    return res.status(500).json({
      message: "Unable to fetch contact enquiry.",
    });
  }
});

// Update enquiry status and admin note (Admin only)
app.patch("/api/admin/contacts/:id", verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNote, adminReply } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid enquiry ID." });
    }

    const updates = {};
    const allowedStatuses = ["New", "In Progress", "Resolved"];

    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid status." });
      }
      updates.status = status;
    }

    if (adminNote !== undefined) {
      if (typeof adminNote !== "string" || adminNote.trim().length > 1000) {
        return res.status(400).json({ message: "Invalid admin note." });
      }
      updates.adminNote = adminNote.trim();
    }
            if (adminReply !== undefined) {
      if (
        typeof adminReply !== "string" ||
        adminReply.trim().length > 2000
      ) {
        return res.status(400).json({
          message: "Invalid customer reply.",
        });
      }

      updates.adminReply = adminReply.trim();
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "Provide a status or admin note.",
      });
    }

    const enquiry = await Contact.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    if (!enquiry) {
      return res.status(404).json({ message: "Enquiry not found." });
    }

    return res.status(200).json({
      message: "Enquiry updated successfully.",
      enquiry,
    });
  } catch (error) {
    console.error("Update contact error:", error.message);
    return res.status(500).json({
      message: "Unable to update enquiry.",
    });
  }
});

// Create website order (guest checkout)
// Guest checkout disabled: website orders require customer authentication.
app.post("/api/orders", (req, res) => {
  return res.status(401).json({
    message: "Please login to place an order.",
  });
});

// Get guest order status using tracking token

app.get("/api/orders/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const token = req.get("X-Order-Tracking-Token");

    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      typeof token !== "string" ||
      token.length !== 64
    ) {
      return res.status(400).json({
        message: "Invalid order tracking request.",
      });
    }

    const trackingTokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const order = await Order.findOne({
      _id: id,
      trackingTokenHash,
    }).select("status createdAt");

    if (!order) {
      return res.status(404).json({
        message: "Order tracking information not found.",
      });
    }

    return res.status(200).json({
      status: order.status,
      createdAt: order.createdAt,
    });
  } catch (error) {
    console.error("Guest order status error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch order status.",
    });
  }
});
// Create order for logged-in mobile customer
app.post("/api/customer/orders", verifyCustomer, async (req, res) => {
  try {
    const { address, items } = req.body;

    if (typeof address !== "string" || !address.trim()) {
      return res.status(400).json({
        message: "Please provide a valid delivery address.",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Your cart is empty.",
      });
    }

    const customer = await Customer.findById(req.customer.id);

    if (!customer) {
      return res.status(404).json({
        message: "Customer account not found.",
      });
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const item of items) {
      if (
        !item ||
        !mongoose.Types.ObjectId.isValid(item.productId) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 100
      ) {
        return res.status(400).json({
          message: "Invalid product or quantity.",
        });
      }

      const product = await Product.findById(item.productId);

      if (!product) {
        return res.status(404).json({
          message: "One of the selected products was not found.",
        });
      }

      orderItems.push({
        product: product._id,
        name: product.name,
        image: product.image || "",
        price: product.price,
        quantity: item.quantity,
      });

      totalAmount += product.price * item.quantity;
    }

    const order = await Order.create({
      customerId: customer._id,
      customer: {
        name: customer.name,
        phone: customer.phone,
        address: address.trim(),
      },
      items: orderItems,
      totalAmount,
    });

    return res.status(201).json({
      message: "Order placed successfully.",
      order,
    });
  } catch (error) {
    console.error("Customer order error:", error.message);

    return res.status(500).json({
      message: "Unable to place your order.",
    });
  }
});

// Get logged-in customer's order history
app.get("/api/customer/orders", verifyCustomer, async (req, res) => {
  try {
    const orders = await Order.find({
      customerId: req.customer.id,
    })
      .sort({ createdAt: -1 })
      .lean();

    // Collect product IDs from previous orders
    const productIds = orders.flatMap((order) =>
      order.items.map((item) => item.product?.toString()).filter(Boolean)
    );

    // Remove duplicate IDs
    const uniqueProductIds = [...new Set(productIds)];

    // Fetch product images from the products collection
    const products = uniqueProductIds.length
      ? await Product.find({ _id: { $in: uniqueProductIds } })
          .select("_id image")
          .lean()
      : [];

    const imageMap = new Map(
      products.map((product) => [
        product._id.toString(),
        product.image || "",
      ])
    );

    // Attach image URLs to order items
    const ordersWithImages = orders.map((order) => ({
      ...order,
      items: order.items.map((item) => ({
        ...item,
        image: item.image || imageMap.get(item.product?.toString()) || "",
      })),
    }));

    return res.status(200).json({
      count: ordersWithImages.length,
      orders: ordersWithImages,
    });
  } catch (error) {
    console.error("Customer order history error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch your order history.",
    });
  }
});

// Get all orders (Admin only)
app.get("/api/admin/orders", verifyAdmin, async (req, res) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Fetch orders error:", error.message);

    res.status(500).json({
      message: "Unable to fetch orders.",
    });
  }
});

// Update order status (Admin only)
app.patch(
  "/api/admin/orders/:id/status",
  verifyAdmin,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const allowedStatuses = [
        "Pending",
        "Confirmed",
        "Packed",
        "Shipped",
        "Delivered",
        "Cancelled",
      ];

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          message: "Invalid order ID.",
        });
      }

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          message: "Invalid order status.",
        });
      }

      const order = await Order.findByIdAndUpdate(
        id,
        { status },
        {
          returnDocument: "after",
          runValidators: true,
        }
      );

      if (!order) {
        return res.status(404).json({
          message: "Order not found.",
        });
      }

      res.status(200).json({
        message: "Order status updated successfully.",
        order,
      });
    } catch (error) {
      console.error("Update order status error:", error.message);

      res.status(500).json({
        message: "Unable to update order status.",
      });
    }
  }
);

// Admin approves or rejects a customer return request
app.patch("/api/admin/orders/:id/return", verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNote = "" } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid order ID." });
    }

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Return status must be Approved or Rejected.",
      });
    }

    if (typeof adminNote !== "string" || adminNote.length > 500) {
      return res.status(400).json({ message: "Invalid admin note." });
    }

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    if (!order.returnRequest?.requested) {
      return res.status(400).json({
        message: "No return request exists for this order.",
      });
    }

    if (order.returnRequest.status !== "Requested") {
      return res.status(400).json({
        message: "This return request has already been reviewed.",
      });
    }

    order.returnRequest.status = status;
    order.returnRequest.adminNote = adminNote.trim();

    if (status === "Rejected") {
      order.refund.status = "Not Applicable";
      order.refund.amount = 0;
    } else {
      order.refund.status = "Pending";
      order.refund.amount = order.totalAmount;
    }

    await order.save();

    return res.status(200).json({
      message: `Return request ${status.toLowerCase()} successfully.`,
      order,
    });
  } catch (error) {
    console.error("Admin return update error:", error.message);
    return res.status(500).json({
      message: "Unable to update return request.",
    });
  }
});

// Admin updates refund progress
app.patch("/api/admin/orders/:id/refund", verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, transactionReference = "" } = req.body;

    const allowedRefundStatuses = [
      "Pending",
      "Processing",
      "Completed",
    ];

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid order ID." });
    }

    if (!allowedRefundStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid refund status.",
      });
    }

    if (
      typeof transactionReference !== "string" ||
      transactionReference.length > 150
    ) {
      return res.status(400).json({
        message: "Invalid transaction reference.",
      });
    }

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    if (order.returnRequest?.status !== "Approved") {
      return res.status(400).json({
        message: "Approve the return request before updating its refund.",
      });
    }

    order.refund.status = status;
    order.refund.transactionReference = transactionReference.trim();
    order.refund.completedAt =
      status === "Completed" ? new Date() : null;

    await order.save();

    return res.status(200).json({
      message: `Refund status updated to ${status}.`,
      order,
    });
  } catch (error) {
    console.error("Admin refund update error:", error.message);
    return res.status(500).json({
      message: "Unable to update refund status.",
    });
  }
});

// Customer signup
app.post("/api/customer/signup", async (req, res) => {
  try {
    const { name, phone, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof phone !== "string" ||
      typeof password !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 80 ||
      !/^\d{10}$/.test(phone.trim()) ||
      password.length < 8
    ) {
      return res.status(400).json({
        message: "Enter a valid name, 10-digit phone number and password (minimum 8 characters).",
      });
    }

    const existingCustomer = await Customer.findOne({
      phone: phone.trim(),
    });

    if (existingCustomer) {
      return res.status(409).json({
        message: "This phone number is already registered.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const customer = await Customer.create({
      name: name.trim(),
      phone: phone.trim(),
      password: hashedPassword,
    });

    const token = jwt.sign(
      {
        id: customer._id.toString(),
        role: "customer",
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(201).json({
      message: "Customer registered successfully.",
      token,
      customer: {
        id: customer._id,
        name: customer.name,
        phone: customer.phone,
      },
    });
  } catch (error) {
    console.error("Customer signup error:", error.message);

    return res.status(500).json({
      message: "Unable to register customer.",
    });
  }
});


// Customer login
app.post("/api/customer/login", async (req, res) => {
  try {
    const { phone, password } = req.body;

    if (
      typeof phone !== "string" ||
      typeof password !== "string" ||
      !/^\d{10}$/.test(phone.trim()) ||
      !password
    ) {
      return res.status(400).json({
        message: "Enter a valid phone number and password.",
      });
    }

    const customer = await Customer.findOne({
      phone: phone.trim(),
    }).select("+password");

    if (!customer) {
      return res.status(401).json({
        message: "Invalid phone number or password.",
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      customer.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid phone number or password.",
      });
    }

    const token = jwt.sign(
      {
        id: customer._id.toString(),
        role: "customer",
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      message: "Customer login successful.",
      token,
      customer: {
        id: customer._id,
        name: customer.name,
        phone: customer.phone,
      },
    });
  } catch (error) {
    console.error("Customer login error:", error.message);

    return res.status(500).json({
      message: "Unable to login.",
    });
  }
});

// Admin login
app.post("/api/admin/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Username and password are required.",
      });
    }

    const admin = await Admin.findOne({
      username: username.trim(),
    });

    if (!admin) {
      return res.status(401).json({
        message: "Invalid username or password.",
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      admin.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid username or password.",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "Server configuration error.",
      });
    }

    const token = jwt.sign(
      {
        id: admin._id,
        username: admin.username,
        role: "admin",
      },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.status(200).json({
      message: "Login successful.",
      token,
    });
  } catch (error) {
    console.error("Admin login error:", error.message);

    res.status(500).json({
      message: "Login failed.",
    });
  }
});


// Add product
app.post("/api/products", verifyAdmin, async (req, res) => {
  try {
    const {
      name,
      category,
      price,
      description,
      image,
      images,
        features,
      wellbeingBenefits,
      featured,
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return res.status(400).json({
        message: "Valid name, category, description and price are required.",
      });
    }
        if (featured !== undefined && typeof featured !== "boolean") {
      return res.status(400).json({
        message: "Featured must be true or false.",
      });
    }

    if (
      features !== undefined &&
      (!Array.isArray(features) ||
        !features.every((feature) => typeof feature === "string"))
    ) {
      return res.status(400).json({
        message: "Features must be an array of strings.",
      });
    }

    if (
      images !== undefined &&
      (!Array.isArray(images) ||
        images.length > 5 ||
        !images.every((url) => typeof url === "string"))
    ) {
      return res.status(400).json({
        message: "Images must be an array of up to 5 image URLs.",
      });
    }

    if (
      wellbeingBenefits !== undefined &&
      (!Array.isArray(wellbeingBenefits) ||
        wellbeingBenefits.length > 10 ||
        !wellbeingBenefits.every(
          (benefit) =>
            benefit &&
            typeof benefit === "object" &&
            !Array.isArray(benefit) &&
            typeof benefit.text === "string" &&
            benefit.text.trim() &&
            (benefit.sourceTitle === undefined ||
              typeof benefit.sourceTitle === "string") &&
            (benefit.sourceUrl === undefined ||
              typeof benefit.sourceUrl === "string")
        ))
    ) {
      return res.status(400).json({
        message: "Wellbeing benefits must contain valid benefit descriptions.",
      });
    }

    const product = await Product.create({
      name: name.trim(),
      category: category.trim(),
      price,
      description: description.trim(),
      image: typeof image === "string" ? image.trim() : "",
      images: Array.isArray(images)
        ? images.map((url) => url.trim()).filter(Boolean)
        : typeof image === "string" && image.trim()
          ? [image.trim()]
          : [],
      features: Array.isArray(features)
        ? features.map((feature) => feature.trim()).filter(Boolean)
        : [],
              featured: featured === true,
      wellbeingBenefits: Array.isArray(wellbeingBenefits)
  ? wellbeingBenefits.map((benefit) => ({
      text: benefit.text.trim(),
      sourceTitle: benefit.sourceTitle?.trim() || "",
      sourceUrl: benefit.sourceUrl?.trim() || "",
      generatedBy:
        benefit.generatedBy === "rule" ? "rule" : "admin",
      approved: benefit.approved === true,
    }))
  : [],
    });

    res.status(201).json({
      message: "Product created successfully.",
      product,
    });
  } catch (error) {
    console.error("Add product error:", error.message);

    res.status(500).json({
      message: "Unable to add product.",
    });
  }
});


// Upload image to Cloudinary
app.post(
  "/api/upload",
  verifyAdmin,
  upload.single("image"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "Please select an image.",
        });
      }

      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "ergospace/products",
            resource_type: "image",
          },
          (error, result) => {
            if (error) {
              reject(error);
            } else {
              resolve(result);
            }
          }
        );

        stream.end(req.file.buffer);
      });

      res.status(200).json({
        message: "Image uploaded successfully.",
        imageUrl: result.secure_url,
      });
    } catch (error) {
      console.error("Image upload error:", error.message);

      res.status(500).json({
        message: "Unable to upload image.",
      });
    }
  }
);

// Upload multiple product gallery images to Cloudinary
app.post(
  "/api/upload-multiple",
  verifyAdmin,
  upload.array("images", 5),
  async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          message: "Please select at least one image.",
        });
      }

      const imageUrls = await Promise.all(
        req.files.map(
          (file) =>
            new Promise((resolve, reject) => {
              const stream = cloudinary.uploader.upload_stream(
                {
                  folder: "ergospace/products",
                  resource_type: "image",
                },
                (error, result) => {
                  if (error) reject(error);
                  else resolve(result.secure_url);
                }
              );

              stream.end(file.buffer);
            })
        )
      );

      res.status(200).json({
        message: "Gallery images uploaded successfully.",
        imageUrls,
      });
    } catch (error) {
      console.error("Multiple image upload error:", error.message);

      res.status(500).json({
        message: "Unable to upload gallery images.",
      });
    }
  }
);

// Update product
app.put("/api/products/:id", verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    const updates = {};

    const allowedFields = [
      "name",
      "category",
      "price",
      "description",
      "image",
      "images",
      "features",
      "wellbeingBenefits",
      "featured",
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }
    if (
      updates.featured !== undefined &&
      typeof updates.featured !== "boolean"
    ) {
      return res.status(400).json({
        message: "Featured must be true or false.",
      });
    }
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No valid fields provided for update.",
      });
    }

    if (
      updates.name !== undefined &&
      (typeof updates.name !== "string" || !updates.name.trim())
    ) {
      return res.status(400).json({
        message: "Product name is invalid.",
      });
    }

    if (
      updates.category !== undefined &&
      (typeof updates.category !== "string" ||
        !updates.category.trim())
    ) {
      return res.status(400).json({
        message: "Product category is invalid.",
      });
    }

    if (
      updates.description !== undefined &&
      (typeof updates.description !== "string" ||
        !updates.description.trim())
    ) {
      return res.status(400).json({
        message: "Product description is invalid.",
      });
    }

    if (
      updates.price !== undefined &&
      (typeof updates.price !== "number" ||
        !Number.isFinite(updates.price) ||
        updates.price < 0)
    ) {
      return res.status(400).json({
        message: "Product price is invalid.",
      });
    }

    if (
      updates.images !== undefined &&
      (!Array.isArray(updates.images) ||
        updates.images.length > 5 ||
        !updates.images.every((url) => typeof url === "string"))
    ) {
      return res.status(400).json({
        message: "Images must be an array of up to 5 image URLs.",
      });
    }

    if (
      updates.features !== undefined &&
      (!Array.isArray(updates.features) ||
        !updates.features.every(
          (feature) => typeof feature === "string"
        ))
    ) {
      return res.status(400).json({
        message: "Features must be an array of strings.",
      });
    }


    // Validate wellbeing benefits
    if (
      updates.wellbeingBenefits !== undefined &&
      (!Array.isArray(updates.wellbeingBenefits) ||
        updates.wellbeingBenefits.length > 10 ||
        !updates.wellbeingBenefits.every(
          (benefit) =>
            benefit &&
            typeof benefit === "object" &&
            !Array.isArray(benefit) &&
            typeof benefit.text === "string" &&
            benefit.text.trim() &&
            (benefit.sourceTitle === undefined ||
              typeof benefit.sourceTitle === "string") &&
            (benefit.sourceUrl === undefined ||
              typeof benefit.sourceUrl === "string") &&
            (benefit.approved === undefined ||
              typeof benefit.approved === "boolean")
        ))
    ) {
      return res.status(400).json({
        message: "Wellbeing benefits contain invalid data.",
      });
    }

    // Normalize product fields
    ["name", "category", "description", "image"].forEach(
      (field) => {
        if (typeof updates[field] === "string") {
          updates[field] = updates[field].trim();
        }
      }
    );

    if (Array.isArray(updates.images)) {
      updates.images = updates.images
        .map((url) => url.trim())
        .filter(Boolean);
    }

    if (Array.isArray(updates.features)) {
      updates.features = updates.features
        .map((feature) => feature.trim())
        .filter(Boolean);
    }

    if (Array.isArray(updates.wellbeingBenefits)) {
      updates.wellbeingBenefits = updates.wellbeingBenefits.map(
        (benefit) => ({
          text: benefit.text.trim(),
          sourceTitle: benefit.sourceTitle?.trim() || "",
          sourceUrl: benefit.sourceUrl?.trim() || "",
         generatedBy:
  benefit.generatedBy === "rule"
    ? "rule"
    : benefit.generatedBy === "ai"
      ? "ai"
      : "admin",
          approved: benefit.approved === true,
        })
      );
    }

    const product = await Product.findByIdAndUpdate(
      id,
      updates,
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    res.status(200).json({
      message: "Product updated successfully.",
      product,
    });
  } catch (error) {
    console.error("Update product error:", error.message);

    res.status(500).json({
      message: "Unable to update product.",
    });
  }
});

// Delete product
app.delete("/api/products/:id", verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    res.status(200).json({
      message: "Product deleted successfully.",
    });
  } catch (error) {
    console.error("Delete product error:", error.message);

    res.status(500).json({
      message: "Unable to delete product.",
    });
  }
});


// Customer cancels an eligible order
app.patch("/api/customer/orders/:id/cancel", verifyCustomer, async (req, res) => {
  try {
    const { id } = req.params;
    const reason = String(req.body.reason || "").trim();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid order ID." });
    }

    if (reason.length < 3 || reason.length > 500) {
      return res.status(400).json({
        message: "Cancellation reason must be between 3 and 500 characters.",
      });
    }

    const order = await Order.findOne({
      _id: id,
      customerId: req.customer.id,
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    if (!["Pending", "Confirmed"].includes(order.status)) {
      return res.status(400).json({
        message: "This order can no longer be cancelled.",
      });
    }

    if (order.cancellation?.requested) {
      return res.status(400).json({
        message: "Cancellation has already been requested.",
      });
    }

    order.status = "Cancelled";
    order.cancellation = {
      requested: true,
      reason,
      requestedAt: new Date(),
      status: "Approved",
      adminNote: "",
    };

    await order.save();

    return res.status(200).json({
      message: "Your order has been cancelled successfully.",
      order,
    });
  } catch (error) {
    console.error("Customer cancellation error:", error.message);
    return res.status(500).json({
      message: "Unable to cancel your order.",
    });
  }
});

// Customer requests a return for a delivered order
app.post("/api/customer/orders/:id/return", verifyCustomer, async (req, res) => {
  try {
    const { id } = req.params;
    const reason = String(req.body.reason || "").trim();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid order ID." });
    }

    if (reason.length < 3 || reason.length > 500) {
      return res.status(400).json({
        message: "Return reason must be between 3 and 500 characters.",
      });
    }

    const order = await Order.findOne({
      _id: id,
      customerId: req.customer.id,
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    if (order.status !== "Delivered") {
      return res.status(400).json({
        message: "A return can only be requested for delivered orders.",
      });
    }

    if (order.returnRequest?.requested) {
      return res.status(400).json({
        message: "A return request already exists for this order.",
      });
    }

    order.returnRequest = {
      requested: true,
      reason,
      requestedAt: new Date(),
      status: "Requested",
      adminNote: "",
    };

    order.refund = {
      status: "Pending",
      amount: order.totalAmount,
      transactionReference: "",
      completedAt: null,
    };

    await order.save();

    return res.status(201).json({
      message: "Your return request has been submitted.",
      order,
    });
  } catch (error) {
    console.error("Customer return error:", error.message);
    return res.status(500).json({
      message: "Unable to submit your return request.",
    });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "Image must be 5 MB or smaller."
          : "Image upload error.",
    });
  }

  if (error.message === "Only image files are allowed.") {
    return res.status(400).json({
      message: error.message,
    });
  }

  if (error.message === "Not allowed by CORS") {
    return res.status(403).json({
      message: "Origin not allowed.",
    });
  }

  console.error("Server error:", error.message);

  res.status(500).json({
    message: "Internal server error.",
  });
});

// MongoDB connection and server start
const PORT = process.env.PORT || 5001;

if (!process.env.MONGO_URI) {
  console.error("MONGO_URI is missing from environment variables.");
  process.exit(1);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully!");

    app.listen(PORT, () => {
      console.log(`ErgoSpace backend running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB Connection Error:", error.message);
    console.error("Error Name:", error.name);
console.error("Error Code:", error.code);
console.error("Full Error:", error);
if (error.reason?.servers) {
  for (const [address, server] of error.reason.servers) {
    console.error("Server:", address);
    console.error("Server Error:", server.error?.message || "No details");
  }
}
    process.exit(1);
  });