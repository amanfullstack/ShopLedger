var test = require('node:test');
var assert = require('node:assert/strict');
var dates = require('../lib/dates');
var orders = require('../lib/orders');
var ledger = require('../lib/ledger');

function orderDates(filters) {
  var db = {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
  return orders.list(db, filters).map(function (order) { return order.date; });
}

function meeraLedger() {
  return {
    customers: [{ id: 1, name: 'Meera', totalBilled: 2432.01, totalSettled: 1200, balance: 1232.01 }],
    nextSettlementId: 1,
    settlements: []
  };
}

test('order history sorts newest first across months and years', function () {
  assert.deepEqual(orderDates(), ['15/03/2022', '30/01/2022', '28/12/2021']);
});

test('date-picker bounds filter orders chronologically', function () {
  assert.deepEqual(orderDates({ from: '2022-01-01' }), ['15/03/2022', '30/01/2022']);
  assert.deepEqual(orderDates({ to: '2022-02-28' }), ['30/01/2022', '28/12/2021']);
  assert.deepEqual(orderDates({ from: '2022-01-01', to: '2022-02-28' }), ['30/01/2022']);
});

test('normalizeDateKey returns year-first keys', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '2022-03-15');
  assert.equal(dates.normalizeDateKey(), '');
});

test('a numeric settlement subtracts 500 from Meera’s balance', function () {
  var db = meeraLedger();
  var result = ledger.recordSettlement(db, 1, 500);
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

test('a string settlement adds numerically to totalSettled', function () {
  var db = meeraLedger();
  var result = ledger.recordSettlement(db, 1, '500');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

test('zero and negative settlements are rejected without changing the ledger', function () {
  [0, -500].forEach(function (amount) {
    var db = meeraLedger();
    assert.equal(ledger.recordSettlement(db, 1, amount).ok, false);
    assert.deepEqual(db, meeraLedger());
  });
});

test('invalid settlement amounts leave the ledger unchanged', function () {
  ['invalid', 'Infinity', '', true, [500], NaN, Infinity].forEach(function (amount) {
    var db = meeraLedger();
    assert.equal(ledger.recordSettlement(db, 1, amount).ok, false);
    assert.deepEqual(db, meeraLedger());
  });
});

test('order history includes an order on both date-picker boundaries', function () {
  assert.deepEqual(orderDates({ from: '2021-12-28', to: '2022-03-15' }), ['15/03/2022', '30/01/2022', '28/12/2021']);
  assert.deepEqual(orderDates({ from: '2021-12-28', to: '2022-01-30' }), ['30/01/2022', '28/12/2021']);
  assert.deepEqual(orderDates({ from: '2022-01-30', to: '2022-01-30' }), ['30/01/2022']);
});

test('a numeric string settlement leaves Meera with a balance of 732.01', function () {
  var db = meeraLedger();
  assert.equal(ledger.recordSettlement(db, 1, '500').ok, true);
  assert.equal(db.customers[0].balance, 732.01);
});
