var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

// Synthetic orders only: never load the JSON database. Like route-created
// items, these carry HSN but no explicit GST override (gstRate is undefined).
function item(id, name, price, qty, hsn) {
  return { id: id, sku: 'TEST-' + id, name: name, price: price, qty: qty,
    hsn: hsn, gstRate: undefined };
}

var cases = [
  {
    name: '#1001-style mixed 5% and 12%, no coupon',
    // Deliberately uses the two slabs requested, not a database fixture.
    order: { id: 1001, coupon: '', items: [
      item(1, 'Dal', 165, 2, '0713'), item(2, 'Butter', 260, 1, '0405')
    ] },
    checkout: [590, 0, 47.7, 23.85, 23.85, 637.7],
    figures: [590, 0, 47.7, 23.85, 23.85, 637.7],
    rows: [[5, 16.5, 330], [12, 31.2, 260]]
  },
  {
    name: '#1002-style SAVE10',
    order: { id: 1002, coupon: 'SAVE10', items: [
      item(1, 'Rice', 640, 1, '1006'), item(2, 'Oil', 190, 2, '1512')
    ] },
    checkout: [1020, 102, 45.9, 22.95, 22.95, 963.9],
    figures: [1020, 102, 45.9, 22.95, 22.95, 963.9],
    rows: [[5, 28.8, 640], [5, 17.1, 380]]
  },
  {
    name: '#1004-style SAVE10 on 2240',
    order: { id: 1004, coupon: 'SAVE10', items: [
      item(1, 'Groundnut oil', 1120, 2, '1508')
    ] },
    checkout: [2240, 150, 104.5, 52.25, 52.25, 2194.5],
    figures: [2240, 150, 104.5, 52.25, 52.25, 2194.5],
    rows: [[5, 104.5, 2240]]
  },
  {
    name: '#1008-style all 18%, no coupon',
    order: { id: 1008, coupon: '', items: [
      item(1, 'Tea', 140, 1, '0902'), item(2, 'Concentrate', 180, 2, '2106')
    ] },
    checkout: [500, 0, 90, 45, 45, 590],
    figures: [500, 0, 90, 45, 45, 590],
    rows: [[18, 25.2, 140], [18, 64.8, 360]]
  }
];

function amounts(result) {
  return ['subtotal', 'discount', 'tax', 'cgst', 'sgst', 'total'].map(function (key) {
    return result[key];
  });
}

cases.forEach(function (fixture, index) {
  // Only the first three fixtures pinned bugs; the 18% control is unchanged.
  var prefix = index < 3 ? 'REGRESSION: ' : 'CURRENT BEHAVIOUR: ';
  test(prefix + fixture.name, function () {
    var order = fixture.order;
    var actual = invoice.computeInvoiceFigures(order);
    var checkout = pricing.computeTotals(order.items, order.coupon);
    assert.deepEqual(amounts(checkout), fixture.checkout, 'checkout reference');
    assert.deepEqual(amounts(actual), fixture.figures, 'invoice figures');
    assert.deepEqual(actual.rows.map(function (row) {
      return [row.gstPercent, row.lineTax, row.line];
    }), fixture.rows, 'invoice line breakdown');
    actual.rows.forEach(function (row, index) {
      var source = order.items[index];
      ['name', 'sku', 'hsn', 'price', 'qty'].forEach(function (key) {
        assert.equal(row[key], source[key], 'preserve ' + key);
      });
    });
  });
});

test('Invoice matches checkout totals, line GST and rendered amounts', function () {
  cases.forEach(function (fixture) {
    var order = fixture.order;
    var checkout = pricing.computeTotals(order.items, order.coupon);
    var actual = invoice.computeInvoiceFigures(order);
    assert.deepEqual(amounts(actual), amounts(checkout), fixture.name);
    actual.rows.forEach(function (row, index) {
      var line = checkout.lines[index];
      assert.equal(row.gstPercent, line.gstPercent, 'line GST slab');
      assert.equal(row.lineTax, line.tax, 'post-discount line GST');
      assert.equal(row.line, line.gross, 'retain gross line display');
    });
    var billedOrder = Object.assign({}, order, { total: checkout.total });
    var html = invoice.render(billedOrder);
    assert.ok(!html.includes('Accountant Reconciliation Notice'), fixture.name);
    assert.ok(html.includes('₹' + checkout.tax.toFixed(2)), 'render billed GST');
    assert.ok(html.includes('₹' + checkout.total.toFixed(2)), 'render billed total');
  });
});
