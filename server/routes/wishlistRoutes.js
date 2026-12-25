const express = require("express");
const router = express.Router();
const wishlistController = require("../controllers/wishlistController");
const authMiddleware = require("../middleware/authMiddleware");

router.use(authMiddleware);
router.get("/", wishlistController.getWishlist);
router.post("/add/:productId", wishlistController.addToWishlist);
router.delete("/remove/:productId", wishlistController.removeFromWishlist);

module.exports = router;
