export function toCents(value) {
  const number=Number(value);
  if(!Number.isFinite(number)||number<0)throw new TypeError("Money values must be finite and non-negative.");
  return Math.round((number+Number.EPSILON)*100);
}
export function fromCents(cents) {
  if(!Number.isSafeInteger(cents)||cents<0)throw new TypeError("Cent values must be safe non-negative integers.");
  return (cents/100).toFixed(2);
}
export function calculateInvoiceTotals(items,invoiceDiscount=0) {
  if(!Array.isArray(items)||items.length===0)throw new TypeError("At least one invoice line item is required.");
  const lines=items.map(item=>{
    const quantity=Number(item.quantity),unitPrice=Number(item.unitPrice),taxRate=Number(item.taxRate??0);
    const discountCents=toCents(item.discountAmount??0);
    if(!Number.isFinite(quantity)||quantity<=0)throw new TypeError("Quantity must be greater than zero.");
    if(!Number.isFinite(unitPrice)||unitPrice<0)throw new TypeError("Unit price cannot be negative.");
    if(!Number.isFinite(taxRate)||taxRate<0||taxRate>100)throw new TypeError("Tax rate must be between 0 and 100.");
    const baseCents=Math.round(quantity*toCents(unitPrice));
    if(discountCents>baseCents)throw new RangeError("Line discount cannot exceed the line amount.");
    return {baseCents,discountCents,netCents:baseCents-discountCents,taxRate};
  });
  const subtotalCents=lines.reduce((sum,line)=>sum+line.baseCents,0);
  const itemDiscountCents=lines.reduce((sum,line)=>sum+line.discountCents,0);
  const netBeforeInvoiceDiscount=lines.reduce((sum,line)=>sum+line.netCents,0);
  const invoiceDiscountCents=toCents(invoiceDiscount);
  if(invoiceDiscountCents>netBeforeInvoiceDiscount)throw new RangeError("Invoice discount cannot exceed the remaining invoice value.");
  let remainingDiscount=invoiceDiscountCents,remainingNet=netBeforeInvoiceDiscount,taxCents=0;
  const lineTotalsCents=lines.map((line,index)=>{
    const allocated=index===lines.length-1?remainingDiscount:remainingNet===0?0:Math.min(remainingDiscount,Math.round(invoiceDiscountCents*line.netCents/netBeforeInvoiceDiscount));
    remainingDiscount-=allocated;remainingNet-=line.netCents;
    const taxable=Math.max(0,line.netCents-allocated);
    const tax=Math.round(taxable*line.taxRate/100);taxCents+=tax;
    return taxable+tax;
  });
  const discountCents=itemDiscountCents+invoiceDiscountCents;
  return {
    subtotal:fromCents(subtotalCents),itemDiscount:fromCents(itemDiscountCents),
    invoiceDiscount:fromCents(invoiceDiscountCents),discountAmount:fromCents(discountCents),
    taxAmount:fromCents(taxCents),totalAmount:fromCents(lineTotalsCents.reduce((a,b)=>a+b,0)),
    lineTotals:lineTotalsCents.map(fromCents)
  };
}
