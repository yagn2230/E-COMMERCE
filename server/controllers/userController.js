const User = require('../models/User');
const bcrypt = require("bcryptjs");
const applySessionCookiePolicy = require('../middleware/sessionCookiePolicy');

exports.createUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof email !== 'string' ||
      !email.trim() ||
      typeof password !== 'string' ||
      !password
    ) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    const newUser = new User({ name: name.trim(), email: normalizedEmail, password, role: 'user' });
    await newUser.save();
    res.status(201).json({
      _id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ message: 'Failed to create account.' });
  }
};

// Login User
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    req.session.regenerate((regenerateError) => {
      if (regenerateError) {
        console.error('Failed to regenerate login session:', regenerateError);
        return res.status(500).json({ message: 'Unable to start a session.' });
      }

      applySessionCookiePolicy(req);
      req.session.user = { id: user._id, name: user.name, email: user.email, role: user.role };
      req.session.save((saveError) => {
        if (saveError) {
          console.error('Failed to save login session:', saveError);
          return res.status(500).json({ message: 'Unable to start a session.' });
        }
        res.json({ message: 'Login successful', user: req.session.user });
      });
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Error logging in.' });
  }
};

// Check Session
exports.checkSession = async (req, res) => {
  if (!req.session?.user?.id) {
    return res.json({ user: null });
  }

  try {
    const user = await User.findById(req.session.user.id).select("_id name email role");
    if (!user) {
      req.session.destroy((error) => {
        if (error) console.error("Failed to destroy stale session:", error);
      });
      return res.json({ user: null });
    }

    req.session.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };
    return res.json({ user: req.session.user });
  } catch (error) {
    console.error("Session validation error:", error);
    return res.status(500).json({ message: "Unable to validate session." });
  }
};

// Logout User
exports.logout = (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      console.error('Logout error:', error);
      return res.status(500).json({ message: 'Unable to log out.' });
    }
    res.clearCookie('connect.sid', {
      httpOnly: true,
      secure: req.secure === true,
      sameSite: req.secure === true ? 'none' : 'lax',
      partitioned: req.secure === true,
    });
    res.json({ message: 'Logged out successfully' });
  });
};

/// Get Shipping Address
exports.getShippingAddress = async (req, res) => {
  try {
    const userId = req.session.user?.id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const user = await User.findById(userId).select('shippingAddress');
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ shippingAddress: user.shippingAddress || {} }); // ✅ wrap it
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch shipping address" });
  }
};


/// Update Shipping Address
exports.updateShippingAddress = async (req, res) => {
  try {
    const userId = req.session.user?.id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.shippingAddress = req.body; // ✅ entire address object
    await user.save();

    res.json({
      message: "Shipping address updated successfully",
      shippingAddress: user.shippingAddress, // ✅ send updated address back
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to update shipping address" });
  }
};
