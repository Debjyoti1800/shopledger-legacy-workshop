const test = require('node:test');
const assert = require('node:assert/strict');

const pricing = require('../lib/pricing');
const invoice = require('../lib/invoice');

test('invoice matches the amount billed and HSN GST breakdown', function () {
  const items = [{ id: 1, name: 'Rice', sku: 'R1', hsn: '1006', price: 100, qty: 1 }];
  const billed = pricing.computeTotals(items, 'WELCOME');
  const order = {
    id: 1,
    items: items,
    coupon: 'WELCOME',
    subtotal: billed.subtotal,
    discount: billed.discount,
    tax: billed.tax,
    total: billed.total
  };

  assert.deepEqual(invoice.computeInvoiceFigures(order), {
    subtotal: billed.subtotal,
    discount: billed.discount,
    tax: billed.tax,
    cgst: billed.cgst,
    sgst: billed.sgst,
    total: billed.total,
    rows: [{
      name: 'Rice',
      sku: 'R1',
      hsn: '1006',
      qty: 1,
      price: 100,
      gstPercent: 5,
      line: 100,
      lineTax: 4.75
    }]
  });
});
