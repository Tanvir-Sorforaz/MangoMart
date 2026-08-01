const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY || "sk_test_placeholder");
const { MongoClient, ObjectId, ServerApiVersion } = require("mongodb");
const { attachCurrentUser, verifyJwt, verifyRoles } = require("./middlewares/authMiddleware");

//add google dns
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);


require("dotenv").config();

const app = express();
const port = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL?.split(",") || true,
    credentials: true,
  })
);
app.use(express.json());

const uri = process.env.MONGODB_URI || `mongodb+srv://${process.env.MONGODB_USER}:${process.env.MONGODB_PASS}@cluster0.67k8bfg.mongodb.net/?appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
  connectTimeoutMS: 15000,
  serverSelectionTimeoutMS: 15000,
});

const databaseName = process.env.DB_NAME || "mangoMart";
const adminEmails = (process.env.ADMIN_EMAILS || "tanvirsf826@gmail.com")
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean);

const sanitizeString = (value = "") => String(value ?? "").replace(/[<>]/g, "").trim();

const normalizePaymentStatus = (value = "") => {
  const status = sanitizeString(value || "pending").toLowerCase();
  return status === "paid" ? "cash on delivery" : status;
};

const sanitizeProduct = (payload = {}) => ({
  name: sanitizeString(payload.name),
  variety: sanitizeString(payload.variety),
  category: sanitizeString(payload.category),
  qualityGrade: sanitizeString(payload.qualityGrade),
  description: sanitizeString(payload.description),
  image: sanitizeString(payload.image),
  season: sanitizeString(payload.season),
  sellerId: sanitizeString(payload.sellerId),
  sellerName: sanitizeString(payload.sellerName),
  sellerEmail: sanitizeString(payload.sellerEmail),
  price: Number(payload.price) || 0,
  stock: Number(payload.stock) || 0,
  minOrder: Number(payload.minOrder) || 1,
  origin: sanitizeString(payload.origin),
  approved: Boolean(payload.approved),
  featured: Boolean(payload.featured),
  rating: Number(payload.rating) || 0,
  reviewCount: Number(payload.reviewCount) || 0,
  createdAt: payload.createdAt || new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

const sanitizeOrder = (payload = {}) => ({
  buyerEmail: sanitizeString(payload.buyerEmail),
  buyerName: sanitizeString(payload.buyerName),
  buyerPhone: sanitizeString(payload.buyerPhone),
  shippingAddress: sanitizeString(payload.shippingAddress),
  note: sanitizeString(payload.note),
  paymentStatus: normalizePaymentStatus(payload.paymentStatus || "pending"),
  fulfillmentStatus: sanitizeString(payload.fulfillmentStatus || "processing"),
  transactionId: sanitizeString(payload.transactionId),
  total: Number(payload.total) || 0,
  createdAt: payload.createdAt || new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  items: Array.isArray(payload.items)
    ? payload.items.map((item) => ({
      productId: sanitizeString(item.productId),
      productName: sanitizeString(item.productName),
      sellerEmail: sanitizeString(item.sellerEmail),
      quantity: Number(item.quantity) || 0,
      price: Number(item.price) || 0,
    }))
    : [],
});

async function run() {
  await client.connect();

  const database = client.db(databaseName);
  const usersCollection = database.collection("users");
  const productsCollection = database.collection("products");
  const cartsCollection = database.collection("carts");
  const ordersCollection = database.collection("orders");
  const reviewsCollection = database.collection("reviews");
  const categoriesCollection = database.collection("categories");
  const testimonialsCollection = database.collection("testimonials");
  const paymentsCollection = database.collection("payments");

  await database.command({ ping: 1 });
  console.log("Connected to MongoDB");

  app.get("/", (req, res) => {
    res.send({ service: "MangoMart API", status: "ok" });
  });

  app.get("/health", (req, res) => {
    res.send({ status: "healthy", timestamp: new Date().toISOString() });
  });

  app.post("/jwt", async (req, res) => {
    const user = req.body || {};
    const email = sanitizeString(user.email);

    if (!email) {
      return res.status(400).send({ error: true, message: "email is required" });
    }

    const existingUser = await usersCollection.findOne({ email });
    const resolvedRole = adminEmails.includes(email) ? "admin" : existingUser?.role || "buyer";
    const token = jwt.sign(
      {
        email,
        role: resolvedRole,
        name: sanitizeString(user.name || existingUser?.name),
      },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "1d" }
    );

    res.send({ token });
  });

  app.put("/users/sync", async (req, res) => {
    const payload = req.body || {};
    const email = sanitizeString(payload.email);

    if (!email) {
      return res.status(400).send({ error: true, message: "email is required" });
    }

    const existingUser = await usersCollection.findOne({ email });
    const derivedRole = adminEmails.includes(email) ? "admin" : existingUser?.role || "buyer";

    const userDocument = {
      name: sanitizeString(payload.name || payload.displayName || email.split("@")[0]),
      email,
      photoURL: sanitizeString(payload.photoURL),
      role: sanitizeString(derivedRole) || "buyer",
      status: sanitizeString(existingUser?.status || payload.status || "active") || "active",
      sellerVerification: sanitizeString(existingUser?.sellerVerification || payload.sellerVerification || "not-requested") || "not-requested",
      phone:
        payload.phone !== undefined
          ? sanitizeString(payload.phone)
          : existingUser?.phone || "",
      updatedAt: new Date().toISOString(),
    };

    const result = await usersCollection.updateOne(
      { email },
      {
        $set: userDocument,
        $setOnInsert: {
          createdAt: new Date().toISOString(),
          blockedReason: "",
        },
      },
      { upsert: true }
    );

    const savedUser = await usersCollection.findOne({ email });
    res.send({ result, user: savedUser });
  });

  app.get("/users/me", verifyJwt, attachCurrentUser(usersCollection), async (req, res) => {
    res.send(req.currentUser);
    console.log("Current user:", req.currentUser);
  });

  app.patch("/users/me", verifyJwt, attachCurrentUser(usersCollection), async (req, res) => {
    const payload = req.body || {};
    const updatedFields = {};

    if (payload.name !== undefined) {
      updatedFields.name = sanitizeString(payload.name);
    }

    if (payload.phone !== undefined) {
      updatedFields.phone = sanitizeString(payload.phone);
    }

    if (!Object.keys(updatedFields).length) {
      return res.status(400).send({ error: true, message: "No profile fields were provided to update." });
    }

    updatedFields.updatedAt = new Date().toISOString();

    const result = await usersCollection.updateOne(
      { email: req.currentUser.email },
      { $set: updatedFields }
    );

    const user = await usersCollection.findOne({ email: req.currentUser.email });
    res.send({ result, user });
  });

  app.get("/users", verifyJwt, attachCurrentUser(usersCollection), verifyRoles("admin"), async (req, res) => {
    const users = await usersCollection.find().sort({ createdAt: -1 }).toArray();
    res.send(users);
  });

  app.post("/users/apply-seller", verifyJwt, attachCurrentUser(usersCollection), async (req, res) => {
    const storeName = sanitizeString(req.body.storeName);
    const orchardLocation = sanitizeString(req.body.orchardLocation);

    if (!storeName || !orchardLocation) {
      return res.status(400).send({ error: true, message: "store name and orchard location are required" });
    }

    const result = await usersCollection.updateOne(
      { email: req.currentUser.email },
      {
        $set: {
          role: req.currentUser.role === "admin" ? "admin" : "buyer",
          sellerVerification: "pending",
          storeName,
          orchardLocation,
          farmCapacity: sanitizeString(req.body.farmCapacity),
          updatedAt: new Date().toISOString(),
        },
      }
    );

    res.send(result);
  });

  app.patch("/users/:id/verification", verifyJwt, attachCurrentUser(usersCollection), verifyRoles("admin"), async (req, res) => {
    const { id } = req.params;
    const { decision } = req.body;

    if (!["approved", "rejected"].includes(decision)) {
      return res.status(400).send({ error: true, message: "invalid verification decision" });
    }

    const result = await usersCollection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          role: decision === "approved" ? "seller" : "buyer",
          sellerVerification: decision,
          updatedAt: new Date().toISOString(),
        },
      }
    );

    res.send(result);
  });

  app.patch("/users/:id/status", verifyJwt, attachCurrentUser(usersCollection), verifyRoles("admin"), async (req, res) => {
    const { id } = req.params;
    const status = sanitizeString(req.body.status);

    if (!["active", "blocked"].includes(status)) {
      return res.status(400).send({ error: true, message: "invalid account status" });
    }

    const result = await usersCollection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          status,
          blockedReason: sanitizeString(req.body.blockedReason),
          updatedAt: new Date().toISOString(),
        },
      }
    );

    res.send(result);
  });

  app.get("/categories", async (req, res) => {
    const categories = await categoriesCollection.find().sort({ name: 1 }).toArray();
    res.send(categories);
  });

  app.get("/testimonials", async (req, res) => {
    const testimonials = await testimonialsCollection.find().sort({ createdAt: -1 }).limit(12).toArray();
    res.send(testimonials);
  });

  app.put("/categories/seed", async (req, res) => {
    const defaults = [
      { name: "Premium Export", qualityGrades: ["A+", "A"], season: "Apr-Jul" },
      { name: "Organic Orchard", qualityGrades: ["A", "B"], season: "May-Aug" },
      { name: "Everyday Table", qualityGrades: ["B", "C"], season: "Apr-Jun" },
    ];

    await categoriesCollection.deleteMany({});
    const result = await categoriesCollection.insertMany(defaults);
    res.send(result);
  });

  app.get("/products", async (req, res) => {
    const { minPrice, maxPrice, quality, seller, search, category } = req.query;
    const authorization = req.headers.authorization;
    let currentUser = null;

    if (authorization?.startsWith("Bearer ")) {
      const token = authorization.split(" ")[1];

      try {
        const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        currentUser = await usersCollection.findOne({ email: sanitizeString(decoded.email) });
      } catch {
        currentUser = null;
      }
    }

    const isAdmin = currentUser?.role === "admin";
    const query = isAdmin
      ? {}
      : {
        $or: [
          { approved: true },
          { approved: "true" },
          { approved: { $exists: false } },
        ],
      };

    if (category) {
      query.category = sanitizeString(category);
    }

    if (quality) {
      query.qualityGrade = sanitizeString(quality);
    }

    if (seller) {
      query.sellerEmail = sanitizeString(seller);
    }

    if (search) {
      query.$or = [
        { name: { $regex: sanitizeString(search), $options: "i" } },
        { variety: { $regex: sanitizeString(search), $options: "i" } },
      ];
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) {
        query.price.$gte = Number(minPrice);
      }
      if (maxPrice) {
        query.price.$lte = Number(maxPrice);
      }
    }

    const products = await productsCollection.find(query).sort({ createdAt: -1 }).toArray();
    res.send(products);
  });

  app.get("/products/featured", async (req, res) => {
    const products = await productsCollection.find({ approved: true, featured: true }).limit(6).toArray();
    res.send(products);
  });

  app.get("/cart/my", verifyJwt, attachCurrentUser(usersCollection), async (req, res) => {
    const cartItems = await cartsCollection.find({ buyerEmail: req.currentUser.email }).sort({ updatedAt: -1 }).toArray();
    res.send(cartItems);
  });

  app.post("/cart", verifyJwt, attachCurrentUser(usersCollection), async (req, res) => {
    const payload = req.body || {};
    const productId = sanitizeString(payload.productId || payload._id);

    if (!productId) {
      return res.status(400).send({ error: true, message: "product id is required" });
    }

    const quantityToAdd = Number(payload.quantity) > 0 ? Number(payload.quantity) : 1;
    const now = new Date().toISOString();

    const result = await cartsCollection.updateOne(
      { buyerEmail: req.currentUser.email, productId },
      {
        $set: {
          buyerEmail: req.currentUser.email,
          productId,
          name: sanitizeString(payload.name),
          image: sanitizeString(payload.image),
          price: Number(payload.price) || 0,
          sellerName: sanitizeString(payload.sellerName),
          sellerEmail: sanitizeString(payload.sellerEmail),
          stock: Number(payload.stock) || 0,
          updatedAt: now,
        },
        $inc: { quantity: quantityToAdd },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );

    res.send(result);
  });

  app.patch("/cart/:productId", verifyJwt, attachCurrentUser(usersCollection), async (req, res) => {
    const productId = sanitizeString(req.params.productId);
    const quantity = Number(req.body.quantity);

    if (!productId) {
      return res.status(400).send({ error: true, message: "product id is required" });
    }

    if (!Number.isFinite(quantity) || quantity < 1) {
      return res.status(400).send({ error: true, message: "quantity must be at least 1" });
    }

    const result = await cartsCollection.updateOne(
      { buyerEmail: req.currentUser.email, productId },
      {
        $set: {
          quantity,
          updatedAt: new Date().toISOString(),
        },
      }
    );

    res.send(result);
  });

  app.delete("/cart/:productId", verifyJwt, attachCurrentUser(usersCollection), async (req, res) => {
    const productId = sanitizeString(req.params.productId);

    if (!productId) {
      return res.status(400).send({ error: true, message: "product id is required" });
    }

    const result = await cartsCollection.deleteOne({ buyerEmail: req.currentUser.email, productId });
    res.send(result);
  });

  app.delete("/cart/clear/my", verifyJwt, attachCurrentUser(usersCollection), async (req, res) => {
    const result = await cartsCollection.deleteMany({ buyerEmail: req.currentUser.email });
    res.send(result);
  });

  app.get("/products/seller/my", verifyJwt, attachCurrentUser(usersCollection), verifyRoles("seller", "admin"), async (req, res) => {
    const query = req.currentUser.role === "admin" ? {} : { sellerEmail: req.currentUser.email };
    const products = await productsCollection.find(query).sort({ createdAt: -1 }).toArray();
    res.send(products);
  });

  app.post("/products", verifyJwt, attachCurrentUser(usersCollection), verifyRoles("seller", "admin"), async (req, res) => {
    const product = sanitizeProduct({
      ...req.body,
      sellerId: String(req.currentUser._id),
      sellerName: req.currentUser.name,
      sellerEmail: req.currentUser.email,
      approved: req.currentUser.role === "admin",
    });

    const result = await productsCollection.insertOne(product);
    res.send(result);
  });

  app.patch("/products/:id", verifyJwt, attachCurrentUser(usersCollection), verifyRoles("seller", "admin"), async (req, res) => {
    const { id } = req.params;
    const existingProduct = await productsCollection.findOne({ _id: new ObjectId(id) });

    if (!existingProduct) {
      return res.status(404).send({ error: true, message: "product not found" });
    }

    if (req.currentUser.role !== "admin" && existingProduct.sellerEmail !== req.currentUser.email) {
      return res.status(403).send({ error: true, message: "forbidden access" });
    }

    const updatedProduct = sanitizeProduct({ ...existingProduct, ...req.body });
    const result = await productsCollection.updateOne({ _id: new ObjectId(id) }, { $set: updatedProduct });
    res.send(result);
  });

  app.delete("/products/:id", verifyJwt, attachCurrentUser(usersCollection), verifyRoles("seller", "admin"), async (req, res) => {
    const { id } = req.params;
    const existingProduct = await productsCollection.findOne({ _id: new ObjectId(id) });

    if (!existingProduct) {
      return res.status(404).send({ error: true, message: "product not found" });
    }

    if (req.currentUser.role !== "admin" && existingProduct.sellerEmail !== req.currentUser.email) {
      return res.status(403).send({ error: true, message: "forbidden access" });
    }

    const result = await productsCollection.deleteOne({ _id: new ObjectId(id) });
    res.send(result);
  });

  app.get("/orders", verifyJwt, attachCurrentUser(usersCollection), verifyRoles("admin"), async (req, res) => {
    const orders = await ordersCollection.find().sort({ createdAt: -1 }).toArray();
    res.send(orders);
  });

  app.get("/orders/my", verifyJwt, attachCurrentUser(usersCollection), async (req, res) => {
    const orders = await ordersCollection.find({ buyerEmail: req.currentUser.email }).sort({ createdAt: -1 }).toArray();
    res.send(orders);
  });

  app.get("/orders/seller", verifyJwt, attachCurrentUser(usersCollection), verifyRoles("seller", "admin"), async (req, res) => {
    const query = req.currentUser.role === "admin" ? {} : { "items.sellerEmail": req.currentUser.email };
    const orders = await ordersCollection.find(query).sort({ createdAt: -1 }).toArray();
    res.send(orders);
  });

  app.post("/orders", verifyJwt, attachCurrentUser(usersCollection), async (req, res) => {
    const order = sanitizeOrder({
      ...req.body,
      buyerEmail: req.currentUser.email,
      buyerName: req.currentUser.name,
    });

    if (!order.items.length) {
      return res.status(400).send({ error: true, message: "order items are required" });
    }

    const result = await ordersCollection.insertOne(order);
    await cartsCollection.deleteMany({
      buyerEmail: req.currentUser.email,
      productId: { $in: order.items.map((item) => item.productId) },
    });
    res.send(result);
  });

  app.patch("/orders/:id/status", verifyJwt, attachCurrentUser(usersCollection), verifyRoles("seller", "admin"), async (req, res) => {
    const { id } = req.params;
    const nextStatus = sanitizeString(req.body.fulfillmentStatus);
    const order = await ordersCollection.findOne({ _id: new ObjectId(id) });

    if (!order) {
      return res.status(404).send({ error: true, message: "order not found" });
    }

    const sellerOwnsOrder = order.items.some((item) => item.sellerEmail === req.currentUser.email);
    if (req.currentUser.role !== "admin" && !sellerOwnsOrder) {
      return res.status(403).send({ error: true, message: "forbidden access" });
    }

    const result = await ordersCollection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          fulfillmentStatus: nextStatus,
          updatedAt: new Date().toISOString(),
        },
      }
    );

    res.send(result);
  });

  app.get("/reviews", async (req, res) => {
    const query = req.query.productId ? { productId: sanitizeString(req.query.productId) } : {};
    const reviews = await reviewsCollection.find(query).sort({ createdAt: -1 }).toArray();
    res.send(reviews);
  });

  app.post("/reviews", verifyJwt, attachCurrentUser(usersCollection), async (req, res) => {
    const review = {
      productId: sanitizeString(req.body.productId),
      productName: sanitizeString(req.body.productName),
      reviewerEmail: req.currentUser.email,
      reviewerName: req.currentUser.name,
      rating: Number(req.body.rating) || 0,
      comment: sanitizeString(req.body.comment),
      createdAt: new Date().toISOString(),
    };

    if (!review.productId || !review.rating) {
      return res.status(400).send({ error: true, message: "product and rating are required" });
    }

    const result = await reviewsCollection.insertOne(review);
    const productReviews = await reviewsCollection.find({ productId: review.productId }).toArray();
    const averageRating = productReviews.reduce((sum, item) => sum + item.rating, 0) / productReviews.length;
    await productsCollection.updateOne(
      { _id: new ObjectId(review.productId) },
      {
        $set: {
          rating: Number(averageRating.toFixed(1)),
          reviewCount: productReviews.length,
        },
      }
    );

    res.send(result);
  });

  app.post("/payments/create-payment-intent", verifyJwt, attachCurrentUser(usersCollection), async (req, res) => {
    const amount = Math.round(Number(req.body.amount) * 100);

    if (!amount || amount < 100) {
      return res.status(400).send({ error: true, message: "amount must be at least 1.00" });
    }

    if (!process.env.STRIPE_SECRET_KEY) {
      return res.send({ clientSecret: "demo-client-secret", isMock: true });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: "usd",
      automatic_payment_methods: { enabled: true },
    });

    res.send({ clientSecret: paymentIntent.client_secret, isMock: false });
  });

  app.post("/payments/record", verifyJwt, attachCurrentUser(usersCollection), async (req, res) => {
    const payment = {
      orderId: sanitizeString(req.body.orderId),
      amount: Number(req.body.amount) || 0,
      buyerEmail: req.currentUser.email,
      transactionId: sanitizeString(req.body.transactionId),
      createdAt: new Date().toISOString(),
    };

    const result = await paymentsCollection.insertOne(payment);
    res.send(result);
  });

  app.get("/analytics/admin", verifyJwt, attachCurrentUser(usersCollection), verifyRoles("admin"), async (req, res) => {
    const [users, orders, products, payments] = await Promise.all([
      usersCollection.find().toArray(),
      ordersCollection.find().toArray(),
      productsCollection.find().toArray(),
      paymentsCollection.find().toArray(),
    ]);

    res.send({
      totalUsers: users.length,
      totalSellers: users.filter((user) => user.role === "seller").length,
      pendingSellers: users.filter((user) => user.sellerVerification === "pending").length,
      blockedUsers: users.filter((user) => user.status === "blocked").length,
      totalOrders: orders.length,
      totalProducts: products.length,
      totalRevenue: payments.reduce((sum, payment) => sum + (payment.amount || 0), 0),
      monthlySales: orders.slice(0, 6).map((order) => ({
        label: order.createdAt?.slice(0, 7) || "n/a",
        sales: order.total || 0,
      })),
    });
  });

  app.get("/analytics/seller", verifyJwt, attachCurrentUser(usersCollection), verifyRoles("seller", "admin"), async (req, res) => {
    const [products, orders] = await Promise.all([
      productsCollection.find({ sellerEmail: req.currentUser.email }).toArray(),
      ordersCollection.find({ "items.sellerEmail": req.currentUser.email }).toArray(),
    ]);

    const salesHistory = orders.map((order) => {
      const sellerItems = order.items.filter((item) => item.sellerEmail === req.currentUser.email);
      const revenue = sellerItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const quantity = sellerItems.reduce((sum, item) => sum + item.quantity, 0);
      return {
        label: order.createdAt?.slice(0, 10) || "n/a",
        revenue,
        quantity,
      };
    });

    res.send({
      totalProducts: products.length,
      availableStock: products.reduce((sum, product) => sum + (product.stock || 0), 0),
      totalOrders: orders.length,
      revenue: salesHistory.reduce((sum, item) => sum + item.revenue, 0),
      salesHistory,
    });
  });

  app.get("/analytics/buyer", verifyJwt, attachCurrentUser(usersCollection), async (req, res) => {
    const orders = await ordersCollection.find({ buyerEmail: req.currentUser.email }).toArray();
    const spent = orders.reduce((sum, order) => sum + (order.total || 0), 0);
    const tracking = orders.slice(0, 4).map((order) => ({
      id: String(order._id),
      fulfillmentStatus: order.fulfillmentStatus,
      paymentStatus: order.paymentStatus,
      total: order.total,
    }));

    res.send({
      totalOrders: orders.length,
      spent,
      tracking,
    });
  });

  app.listen(port, () => {
    console.log(`MangoMart server listening on port ${port}`);
  });
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
