const test = require('node:test');
const assert = require('node:assert/strict');

const pricing = require('../lib/pricing');
const invoice = require('../lib/invoice');
const reports = require('../lib/reports');

test('CURRENT BEHAVIOUR: pricing uses HSN GST and discounts subtotal before tax', function () {
  const items = [{ id: 1, name: 'Rice', sku: 'R1', hsn: '1006', price: 100, qty: 1 }];
  const totals = pricing.computeTotals(items, 'WELCOME');

  assert.deepEqual({
    subtotal: totals.subtotal,
    discount: totals.discount,
    taxable: totals.taxable,
    tax: totals.tax,
    cgst: totals.cgst,
    sgst: totals.sgst,
    total: totals.total
  }, {
    subtotal: 100,
    discount: 5,
    taxable: 95,
    tax: 4.75,
    cgst: 2.38,
    sgst: 2.37,
    total: 99.75
  });
});

test('invoice uses billed HSN GST, coupon discount, and total', function () {
  const order = {
    id: 1,
    items: [{ id: 1, name: 'Rice', sku: 'R1', hsn: '1006', price: 100, qty: 1 }],
    coupon: 'WELCOME',
    subtotal: 100,
    discount: 5,
    tax: 4.75,
    total: 99.75
  };
  const figures = invoice.computeInvoiceFigures(order);

  assert.deepEqual({
    subtotal: figures.subtotal,
    discount: figures.discount,
    tax: figures.tax,
    cgst: figures.cgst,
    sgst: figures.sgst,
    total: figures.total,
    rowRate: figures.rows[0].gstPercent,
    rowTax: figures.rows[0].lineTax
  }, {
    subtotal: 100,
    discount: 5,
    tax: 4.75,
    cgst: 2.38,
    sgst: 2.37,
    total: 99.75,
    rowRate: 5,
    rowTax: 4.75
  });

  const db = { orders: [order] };
  const reconciliation = reports.getGstReconciliation(db);
  assert.equal(reconciliation.mismatchCount, 0);
  assert.equal(reconciliation.rows[0].delta, 0);
  assert.equal(reconciliation.rows[0].invoiceTax, 4.75);
  assert.equal(reconciliation.rows[0].ledgerTax, 4.75);
});

test('invoice renderer shows HSN GST and billed total without a false mismatch notice', function () {
  const html = invoice.render({
    id: 2,
    items: [{ name: 'Rice', hsn: '1006', price: 100, qty: 1 }],
    subtotal: 100,
    discount: 0,
    tax: 5,
    total: 105
  });

  assert.match(html, /GST %<\/th>/);
  assert.match(html, /5%<\/td>/);
  assert.match(html, /Invoice Total<\/td><td class="r">₹105\.00<\/td>/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});
