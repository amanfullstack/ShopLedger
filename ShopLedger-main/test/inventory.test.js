var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

test('inventory accepts the last sellable unit', function () {
  assert.equal(inventory.check([{ id: 1, stock: 1 }], [{ id: 1, qty: 1 }]).ok, true);
});

test('inventory rejects two units when one is sellable', function () {
  assert.equal(inventory.check([{ id: 1, stock: 1 }], [{ id: 1, qty: 2 }]).ok, false);
});

test('inventory accepts zero units when one is sellable', function () {
  assert.equal(inventory.check([{ id: 1, stock: 1 }], [{ id: 1, qty: 0 }]).ok, true);
});

test('inventory accepts the last unit after wholesale holds', function () {
  var product = { id: 1, stock: 4, reserved: 3 };
  assert.equal(inventory.getSellableStock(product), 1);
  assert.equal(inventory.check([product], [{ id: 1, qty: 1 }]).ok, true);
});

function pendingOrder() {
  var product = { id: 1, sku: 'RICE', name: 'Rice', hsn: '1006', price: 80, stock: 4, reserved: 2 };
  var items = [{ id: product.id, sku: product.sku, name: product.name, hsn: product.hsn, price: product.price, qty: 1 }];
  return { products: [product], orders: [{ id: 10, status: 'pending', paymentMode: 'cash', items: items }] };
}

function stockLevels(db) {
  return { stock: db.products[0].stock, reserved: db.products[0].reserved };
}

test('cancelling a pending order restores physical stock and preserves holds', function () {
  var db = pendingOrder();
  assert.deepEqual(stockLevels(db), { stock: 4, reserved: 2 });
  inventory.reserve(db.products, db.orders[0].items);
  assert.deepEqual(stockLevels(db), { stock: 3, reserved: 2 });
  assert.equal(orders.cancel(db, 10).ok, true);
  assert.equal(db.orders[0].status, 'cancelled');
  assert.deepEqual(stockLevels(db), { stock: 4, reserved: 2 });
});

test('selling the last unit and cancelling restores stock exactly once', function () {
  var db = pendingOrder();
  db.products[0].reserved = 3;
  assert.equal(inventory.check(db.products, db.orders[0].items).ok, true);
  inventory.reserve(db.products, db.orders[0].items);
  assert.deepEqual(stockLevels(db), { stock: 3, reserved: 3 });
  assert.equal(orders.cancel(db, 10).ok, true);
  assert.deepEqual(stockLevels(db), { stock: 4, reserved: 3 });
  assert.equal(orders.cancel(db, 10).ok, false);
  assert.deepEqual(stockLevels(db), { stock: 4, reserved: 3 });
});

test('repeated product lines cannot exceed the combined sellable stock', function () {
  var product = { id: 1, stock: 4, reserved: 1 };
  assert.equal(inventory.check([product], [{ id: 1, qty: 2 }, { id: 1, qty: 2 }]).ok, false);
});
