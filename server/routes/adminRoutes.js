const express = require("express");
const router = express.Router();

// Import controllers and middleware
const adminController = require("../controllers/adminController");
const analytics = require("../controllers/analyticsController"); // Ensure this exports the necessary functions
const isAdmin = require("../middleware/isAdmin");
const authMiddleware = require("../middleware/authMiddleware");

router.use(authMiddleware, isAdmin);

// User management
router.get("/dashboard", adminController.getDashboard);
router.get("/users", adminController.getAllUsers);
router.get("/users/:id", adminController.getUserById);
router.put("/users/:id", adminController.updateUser);
router.delete("/users/:id", adminController.deleteUser);

// Product management
router.post("/products", adminController.createProduct);
router.get("/products", adminController.getAllProducts);
router.get("/products/:id", adminController.getProductById);
router.put("/products/:id", adminController.updateProduct);
router.delete("/products/:id", adminController.deleteProduct);

router.post('/coupon', adminController.createCoupon);
router.get('/coupons', adminController.getAllCoupons);
router.delete('/coupon/:id', adminController.deleteCoupon);

router.get('/analytics', analytics.getSalesAnalytics);

module.exports = router;
