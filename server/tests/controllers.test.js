const test = require('node:test');
const assert = require('node:assert/strict');

const User = require('../models/User');
const Product = require('../models/productModel');
const Order = require('../models/Order');
const userController = require('../controllers/userController');
const orderController = require('../controllers/orderController');
const applySessionCookiePolicy = require('../middleware/sessionCookiePolicy');

const response = () => ({
  statusCode: 200,
  body: undefined,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

const withPatchedMethods = async (target, replacements, action) => {
  const originals = Object.fromEntries(
    Object.keys(replacements).map(key => [key, target[key]])
  );
  Object.assign(target, replacements);
  try {
    await action();
  } finally {
    Object.assign(target, originals);
  }
};

test('public registration cannot assign an admin role or read back the password', async () => {
  await withPatchedMethods(User, {
    findOne: async () => null,
  }, async () => {
    const originalSave = User.prototype.save;
    User.prototype.save = async function save() {
      this.password = 'hashed-password';
    };
    try {
      const res = response();
      await userController.createUser({
        body: { name: 'Test User', email: 'TEST@example.com', password: 'secret1', role: 'admin' },
      }, res);

      assert.equal(res.statusCode, 201);
      assert.equal(res.body.role, 'user');
      assert.equal(res.body.email, 'test@example.com');
      assert.equal(Object.hasOwn(res.body, 'password'), false);
    } finally {
      User.prototype.save = originalSave;
    }
  });
});

test('session cookies use cross-site-safe flags for HTTPS and local-safe flags for HTTP', () => {
  const secureRequest = { secure: true, session: { cookie: {} } };
  applySessionCookiePolicy(secureRequest);
  assert.equal(secureRequest.session.cookie.secure, true);
  assert.equal(secureRequest.session.cookie.sameSite, 'none');
  assert.equal(secureRequest.session.cookie.partitioned, true);

  const localRequest = { secure: false, session: { cookie: {} } };
  applySessionCookiePolicy(localRequest);
  assert.equal(localRequest.session.cookie.secure, false);
  assert.equal(localRequest.session.cookie.sameSite, 'lax');
  assert.equal(localRequest.session.cookie.partitioned, false);
});

test('an anonymous session check returns an empty user without an authorization error', async () => {
  const res = response();
  await userController.checkSession({ session: {} }, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { user: null });
});

test('order placement rejects online payment methods without creating an order', async () => {
  const originalCreate = Order.create;
  const originalFindOne = Order.findOne;
  Order.findOne = async () => null;
  let createCalled = false;
  Order.create = async () => {
    createCalled = true;
  };
  try {
    const res = response();
    await orderController.placeOrder({
      user: { _id: 'user-id' },
      body: {
        requestId: 'payment-12345678',
        products: [{ productId: 'product-id', quantity: 1 }],
        paymentMethod: 'UPI',
      },
    }, res);

    assert.equal(res.statusCode, 501);
    assert.equal(createCalled, false);
  } finally {
    Order.create = originalCreate;
    Order.findOne = originalFindOne;
  }
});

test('order placement accepts a valid idempotency header when the body ID is invalid', async () => {
  await withPatchedMethods(Order, {
    findOne: async () => null,
  }, async () => {
    const res = response();
    await orderController.placeOrder({
      user: { _id: 'user-id' },
      body: {
        requestId: 'short',
        paymentMethod: 'UPI',
        products: [{ productId: 'product-id', quantity: 1 }],
      },
      get: name => name === 'Idempotency-Key' ? 'header-request-123' : undefined,
    }, res);

    assert.equal(res.statusCode, 501);
    assert.equal(res.body.message, 'Online payments are not available yet. Please choose Cash on Delivery.');
  });
});

test('order placement recalculates price and shipping on the server', async () => {
  const productId = '64b000000000000000000001';
  const product = {
    _id: productId,
    title: 'Test product',
    price: { amount: 950 },
    stock: 3,
    isActive: true,
  };
  let createdOrder;
  await withPatchedMethods(Product, {
    findById: async () => product,
    updateOne: async () => ({ matchedCount: 1 }),
  }, async () => {
    const originalCreate = Order.create;
    const originalFindOne = Order.findOne;
    Order.findOne = async () => null;
    Order.create = async order => {
      createdOrder = order;
      return order;
    };
    try {
      const res = response();
      await orderController.placeOrder({
        user: { _id: 'user-id' },
        body: {
          requestId: 'request-12345678',
          products: [{ productId, quantity: 1, price: 1 }],
          shippingAddress: {
            firstName: 'Test',
            lastName: 'Customer',
            address: '1 Test Road',
            city: 'Test City',
            state: 'Test State',
            postalCode: '12345',
            country: 'India',
          },
          paymentMethod: 'Cash on Delivery',
          totalAmount: 1,
          shippingFee: 0,
        },
      }, res);

      assert.equal(res.statusCode, 201);
      assert.equal(createdOrder.products[0].price, 950);
      assert.equal(createdOrder.shippingFee, 50);
      assert.equal(createdOrder.totalAmount, 1000);
      assert.equal(createdOrder.shippingAddress.fullName, 'Test Customer');
    } finally {
      Order.create = originalCreate;
      Order.findOne = originalFindOne;
    }
  });
});

test('replayed order request returns the existing order without changing stock', async () => {
  const existingOrder = { _id: 'existing-order' };
  const originalFindOne = Order.findOne;
  const originalFindById = Product.findById;
  let productLookupCalled = false;
  Order.findOne = async () => existingOrder;
  Product.findById = async () => {
    productLookupCalled = true;
    throw new Error('should not load products for an existing request');
  };
  try {
    const res = response();
    await orderController.placeOrder({
      user: { _id: 'user-id' },
      body: { requestId: 'replay-12345678', products: [] },
    }, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.order, existingOrder);
    assert.equal(productLookupCalled, false);
  } finally {
    Order.findOne = originalFindOne;
    Product.findById = originalFindById;
  }
});

test('free shipping starts only above the configured 5,000 INR threshold', async () => {
  const productId = '64b000000000000000000003';
  const product = {
    _id: productId,
    title: 'Threshold product',
    price: { amount: 5000 },
    stock: 2,
    isActive: true,
  };
  let createdOrder;
  await withPatchedMethods(Product, {
    findById: async () => product,
    updateOne: async () => ({ matchedCount: 1 }),
  }, async () => {
    const originalCreate = Order.create;
    const originalFindOne = Order.findOne;
    Order.findOne = async () => null;
    Order.create = async order => {
      createdOrder = order;
      return order;
    };
    try {
      const req = {
        user: { _id: 'user-id' },
        body: {
          requestId: 'threshold-123456',
          products: [{ productId, quantity: 1 }],
          shippingAddress: {
            fullName: 'Test Customer',
            address: '1 Test Road',
            city: 'Test City',
            state: 'Test State',
            postalCode: '12345',
            country: 'India',
          },
          paymentMethod: 'Cash on Delivery',
        },
      };
      const atThreshold = response();
      await orderController.placeOrder(req, atThreshold);
      assert.equal(createdOrder.shippingFee, 50);

      product.price.amount = 5001;
      const aboveThreshold = response();
      await orderController.placeOrder(req, aboveThreshold);
      assert.equal(createdOrder.shippingFee, 0);
    } finally {
      Order.create = originalCreate;
      Order.findOne = originalFindOne;
    }
  });
});

test('order stock decrements are rolled back if order persistence fails', async () => {
  const productId = '64b000000000000000000002';
  const product = {
    _id: productId,
    title: 'Test product',
    price: { amount: 100 },
    stock: 2,
    isActive: true,
  };
  const stockChanges = [];
  await withPatchedMethods(Product, {
    findById: async () => product,
    updateOne: async (_filter, update) => {
      stockChanges.push(update.$inc.stock);
      return { matchedCount: 1 };
    },
  }, async () => {
    const originalCreate = Order.create;
    const originalFindOne = Order.findOne;
    Order.findOne = async () => null;
    const originalConsoleError = console.error;
    Order.create = async () => {
      throw new Error('database write failed');
    };
    console.error = () => {};
    try {
      const res = response();
      await orderController.placeOrder({
        user: { _id: 'user-id' },
        body: {
          requestId: 'rollback-12345678',
          products: [{ productId, quantity: 1 }],
          shippingAddress: {
            fullName: 'Test Customer',
            address: '1 Test Road',
            city: 'Test City',
            state: 'Test State',
            postalCode: '12345',
            country: 'India',
          },
          paymentMethod: 'Cash on Delivery',
        },
      }, res);

      assert.equal(res.statusCode, 500);
      assert.deepEqual(stockChanges, [-1, 1]);
    } finally {
      Order.create = originalCreate;
      Order.findOne = originalFindOne;
      console.error = originalConsoleError;
    }
  });
});

test('admin routes require a database-authenticated admin on every endpoint', () => {
  const adminRoutes = require('../routes/adminRoutes');
  const authMiddleware = require('../middleware/authMiddleware');
  const isAdmin = require('../middleware/isAdmin');

  assert.equal(adminRoutes.stack[0].handle, authMiddleware);
  assert.equal(adminRoutes.stack[1].handle, isAdmin);

  const wishlistRoutes = require('../routes/wishlistRoutes');
  assert.equal(wishlistRoutes.stack[0].handle, authMiddleware);

  const productRoutes = require('../routes/productRoutes');
  const reviewRoute = productRoutes.stack.find(layer => layer.route?.path === '/:productId/reviews');
  assert.ok(reviewRoute.route.stack.some(layer => layer.handle === authMiddleware));
});

test('order cancellation uses valid delivery states and does not mark COD as a refund', async () => {
  const order = {
    user: { toString: () => 'user-id' },
    deliveryStatus: 'Processing',
    paymentStatus: 'Pending',
    save: async () => order,
  };
  await withPatchedMethods(Order, {
    findById: async () => order,
  }, async () => {
    const res = response();
    await orderController.cancelOrder({
      params: { orderId: 'order-id' },
      body: { cancelReason: 'Changed my mind' },
      user: { _id: { toString: () => 'user-id' } },
    }, res);

    assert.equal(res.statusCode, 200);
    assert.equal(order.deliveryStatus, 'Cancelled');
    assert.equal(order.paymentStatus, 'Pending');
  });
});

test('admin order status rejects values outside the order schema enum', async () => {
  const res = response();
  await orderController.updateOrderStatus({
    params: { orderId: 'order-id' },
    body: { deliveryStatus: 'Compromised' },
  }, res);

  assert.equal(res.statusCode, 400);
});
