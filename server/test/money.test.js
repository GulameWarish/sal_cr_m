import test from "node:test";
import assert from "node:assert/strict";
import { calculateInvoiceTotals, toCents, fromCents } from "../src/lib/money.js";
test("converts rupees to integer paise and back",()=>{assert.equal(toCents(12.34),1234);assert.equal(fromCents(1234),"12.34")});
test("calculates item discount, invoice discount and tax",()=>{
 const t=calculateInvoiceTotals([{quantity:1,unitPrice:100,discountAmount:10,taxRate:18},{quantity:2,unitPrice:50,discountAmount:0,taxRate:5}],10);
 assert.equal(t.subtotal,"200.00");assert.equal(t.itemDiscount,"10.00");assert.equal(t.invoiceDiscount,"10.00");
 assert.equal(t.discountAmount,"20.00");assert.equal(t.taxAmount,"20.00");assert.equal(t.totalAmount,"200.00");
});
test("rejects discounts larger than the invoice value",()=>assert.throws(()=>calculateInvoiceTotals([{quantity:1,unitPrice:100}],101),/cannot exceed/));
test("rejects invalid quantities and negative money",()=>{assert.throws(()=>calculateInvoiceTotals([{quantity:0,unitPrice:20}]),/Quantity/);assert.throws(()=>toCents(-2),/non-negative/)});
