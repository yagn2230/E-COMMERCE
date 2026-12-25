const mongoose = require('mongoose');
const Product = require('../models/productModel');

// Get all products (populate category info)
exports.getAllProducts = async (req, res) => {
    try {
        const parsedLimit = Number.parseInt(req.query.limit, 10);
        const parsedPage = Number.parseInt(req.query.page, 10);
        const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : 20;
        const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
        const sortOptions = {
            featured: { isFeatured: -1, createdAt: -1 },
            price_asc: { 'price.amount': 1 },
            price_desc: { 'price.amount': -1 },
            rating_desc: { rating: -1 },
            newest: { createdAt: -1 },
        };
        const sort = sortOptions[req.query.sort] || { createdAt: -1 };

        const skip = (page - 1) * limit;

        // ✅ Filter object
        const filter = {};

        if (req.query.category) {
            filter.category = req.query.category;
        }

        if (req.query.minPrice || req.query.maxPrice) {
            const minPrice = req.query.minPrice === undefined ? undefined : Number(req.query.minPrice);
            const maxPrice = req.query.maxPrice === undefined ? undefined : Number(req.query.maxPrice);
            if (
                (minPrice !== undefined && (!Number.isFinite(minPrice) || minPrice < 0)) ||
                (maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice < 0)) ||
                (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice)
            ) {
                return res.status(400).json({ message: 'Enter a valid price range.' });
            }
            filter['price.amount'] = {};
            if (minPrice !== undefined) filter['price.amount'].$gte = minPrice;
            if (maxPrice !== undefined) filter['price.amount'].$lte = maxPrice;
        }

        if (req.query.brand) {
            filter.brand = { $regex: req.query.brand, $options: 'i' };
        }

        if (req.query.inStock === 'true') {
            filter.stock = { $gt: 0 };
        }

        if (req.query.rating) {
            const rating = Number(req.query.rating);
            if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
                return res.status(400).json({ message: 'Rating must be between 0 and 5.' });
            }
            filter.rating = { $gte: rating };
        }

        if (req.query.onSale === 'true') {
            filter.$expr = { $gt: ['$originalPrice.amount', '$price.amount'] };
        }

        if (req.query.freeShipping === 'true') {
            filter.freeShipping = true;
        }

        const products = await Product.find(filter)
            .populate('category', 'name _id')
            .sort(sort)
            .skip(skip)
            .limit(limit);

        const totalCount = await Product.countDocuments(filter);

        res.status(200).json({
            products,
            totalCount,
            totalPages: Math.ceil(totalCount / limit),
        });
    } catch (error) {
        console.error('Error fetching filtered products:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};



// serch products by name or description

exports.searchProducts = async (req, res) => {
    try {
        const query = req.query.q;
        if (!query) {
            return res.status(400).json({ message: "No search query provided" });
        }

        // Search in title or description
        const products = await Product.find({
            $or: [
                { title: { $regex: query, $options: 'i' } },
                { description: { $regex: query, $options: 'i' } }
            ]
        });

        res.status(200).json(products);
    } catch (error) {
        console.error("Search error:", error);
        res.status(500).json({ message: "Search failed", error: error.message });
    }
};


// Get related products by category
exports.listRelated = async (req, res) => {
    try {
        const { productId } = req.params;
        const limitQuery = parseInt(req.query.limit, 10);
        const limit = Number.isInteger(limitQuery) && limitQuery > 0 ? limitQuery : 8;

        // Validate productId
        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({ message: 'Invalid product ID format' });
        }

        // Find the main product
        const product = await Product.findById(productId).exec();
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        if (!product.category) {
            return res.status(400).json({ message: 'Product category not set' });
        }

        // Find related products in the same category excluding current product
        const related = await Product.find({
            category: product.category,
            _id: { $ne: productId },
        })
            .limit(limit)
            .populate('category', '_id name')
            .lean()
            .exec();

        res.json(related);
    } catch (error) {
        console.error('Error in listRelated:', error);
        res.status(500).json({ message: 'Server error fetching related products' });
    }
};

// Get single product by ID middleware (optional)
exports.productById = async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid product ID format' });
    }

    try {
        const product = await Product.findById(id).populate('category').exec();

        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }

        res.json(product);
    } catch (err) {
        console.error('Error fetching product by ID:', err);
        res.status(500).json({ error: 'Server error' });
    }
};

// Get all unique brands
exports.getAllBrands = async (req, res) => {
  try {
    const brands = await Product.distinct('brand');
    res.status(200).json({ brands });
  } catch (error) {
    console.error('Error fetching brands:', error);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Add a review to a product
exports.addReview = async (req, res) => {
    try {
        const { rating, comment } = req.body;
        const numericRating = Number(rating);

        if (
            !Number.isInteger(numericRating) ||
            numericRating < 1 ||
            numericRating > 5 ||
            typeof comment !== 'string' ||
            !comment.trim()
        ) {
            return res.status(400).json({ message: 'All fields are required.' });
        }

        const productId = req.params.productId;
        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({ message: 'Invalid product ID format' });
        }

        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ message: 'Product not found.' });
        }

        const existingReview = product.reviews.find(
            review => review.userId?.toString() === req.user._id.toString()
        );
        if (existingReview) {
            return res.status(409).json({ message: 'You have already reviewed this product.' });
        }

        const newReview = {
            userId: req.user._id,
            username: req.user.name,
            rating: numericRating,
            comment: comment.trim(),
        };
        product.reviews.push(newReview);
        product.reviewsCount = product.reviews.length;
        product.rating = Number(
            (product.reviews.reduce((sum, review) => sum + review.rating, 0) / product.reviews.length).toFixed(2)
        );

        await product.save();

        res.status(201).json(product.reviews[product.reviews.length - 1]);
    } catch (error) {
        console.error('Error adding review:', error);
        res.status(500).json({ message: 'Server error.' });
    }
};

// Get product by slug
exports.getProductBySlug = async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug }).populate("category");
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
};

