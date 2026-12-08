import { useCallback, useEffect, useMemo, useState } from "react";

const NAV = [
  { id:"dashboard", label:"Overview", icon:"▦", group:"WORKSPACE" },
  { id:"customers", label:"Customers", icon:"♙" },
  { id:"appointments", label:"Appointments", icon:"▣" },
  { id:"services", label:"Services", icon:"✂" },
  { id:"packages", label:"Packages & memberships", icon:"◈" },
  { id:"history", label:"Service history", icon:"◷" },
  { id:"staff", label:"Staff profiles", icon:"♧" },
  { id:"team", label:"Team & access", icon:"♟" },
  { id:"branches", label:"Branches", icon:"⌂" },
  { id:"billing", label:"Billing & payments", icon:"▤" },
  { id:"loyalty", label:"Loyalty & rewards", icon:"♛" },
  { id:"campaigns", label:"Campaigns", icon:"✉" },
  { id:"inventory", label:"Inventory", icon:"◇" },
  { id:"expenses", label:"Expenses", icon:"₹" },
  { id:"reports", label:"Reports & analytics", icon:"▥" },
  { id:"settings", label:"Settings", icon:"⚙", group:"MANAGE" }
];

const MOCK = {
  customers:[
    {id:"c1",fullName:"Ananya Sharma",phone:"+91 98765 43210",email:"ananya@example.com",city:"Delhi",totalVisits:12,lifetimeSpend:"18400",loyaltyPoints:240,lastVisitAt:"2026-12-04"},
    {id:"c2",fullName:"Priya Verma",phone:"+91 98111 22334",email:"priya@example.com",city:"Noida",totalVisits:8,lifetimeSpend:"12600",loyaltyPoints:160,lastVisitAt:"2026-12-02"},
    {id:"c3",fullName:"Meera Khan",phone:"+91 98990 11223",email:"meera@example.com",city:"Ghaziabad",totalVisits:4,lifetimeSpend:"5400",loyaltyPoints:65,lastVisitAt:"2026-11-18"},
    {id:"c4",fullName:"Riya Gupta",phone:"+91 98100 44332",email:"riya@example.com",city:"Delhi",totalVisits:2,lifetimeSpend:"2200",loyaltyPoints:20,lastVisitAt:"2026-10-22"}
  ],
  services:[
    {id:"s1",name:"Signature Facial",description:"Deep cleanse and hydration",durationMinutes:60,price:"1800",taxRate:"0",isActive:true},
    {id:"s2",name:"Hair Spa",description:"Nourishing hair treatment",durationMinutes:75,price:"2200",taxRate:"0",isActive:true},
    {id:"s3",name:"Bridal Makeup",description:"Bridal makeup consultation and application",durationMinutes:180,price:"15000",taxRate:"0",isActive:true},
    {id:"s4",name:"Manicure & Pedicure",description:"Classic hand and foot care",durationMinutes:90,price:"1600",taxRate:"0",isActive:true}
  ],
  packages:[{id:"pk1",name:"Glow & Go Package",description:"Facial and hair spa bundle",price:"3500",validityDays:60},{id:"pk2",name:"Bridal Preparation",description:"Pre-bridal service bundle",price:"12000",validityDays:90}],\n  staff:[
    {id:"st1",displayName:"Neha Singh",jobTitle:"Senior Stylist",phone:"+91 98700 11122",commissionRate:"8",isActive:true},
    {id:"st2",displayName:"Simran Kaur",jobTitle:"Makeup Artist",phone:"+91 98700 11123",commissionRate:"10",isActive:true},
    {id:"st3",displayName:"Pooja Das",jobTitle:"Skin Therapist",phone:"+91 98700 11124",commissionRate:"7",isActive:true}
  ],
  appointments:[
    {id:"a1",customerName:"Ananya Sharma",staffName:"Neha Singh",serviceName:"Hair Spa",startAt:"2026-12-08T11:00:00+05:30",status:"confirmed"},
    {id:"a2",customerName:"Priya Verma",staffName:"Pooja Das",serviceName:"Signature Facial",startAt:"2026-12-08T13:30:00+05:30",status:"checked_in"},
    {id:"a3",customerName:"Meera Khan",staffName:"Simran Kaur",serviceName:"Bridal Makeup",startAt:"2026-12-08T16:00:00+05:30",status:"requested"}
  ],
  invoices:[
    {id:"i1",invoiceNumber:"INV-20261208-001",customerName:"Ananya Sharma",totalAmount:"2200",amountPaid:"2200",balanceDue:"0",status:"paid",createdAt:"2026-12-08"},
    {id:"i2",invoiceNumber:"INV-20261208-002",customerName:"Priya Verma",totalAmount:"1800",amountPaid:"1000",balanceDue:"800",status:"partially_paid",createdAt:"2026-12-08"},
    {id:"i3",invoiceNumber:"INV-20261207-003",customerName:"Meera Khan",totalAmount:"5400",amountPaid:"0",balanceDue:"5400",status:"issued",createdAt:"2026-12-07"}
  ],
  inventory:[
    {id:"p1",name:"Hydrating Face Mask",sku:"SKN-001",category:"Skincare",stockQuantity:"12",minimumStock:"5",purchasePrice:"350",sellingPrice:"650"},
    {id:"p2",name:"Argan Hair Serum",sku:"HAIR-014",category:"Haircare",stockQuantity:"3",minimumStock:"5",purchasePrice:"420",sellingPrice:"750"},
    {id:"p3",name:"Nail Care Kit",sku:"NAIL-009",category:"Nail care",stockQuantity:"18",minimumStock:"4",purchasePrice:"280",sellingPrice:"550"}
  ],
  expenses:[
    {id:"e1",category:"Products",description:"Skincare supplies",amount:"8500",paymentMethod:"upi",paidAt:"2026-12-06"},
    {id:"e2",category:"Utilities",description:"Electricity bill",amount:"4200",paymentMethod:"bank_transfer",paidAt:"2026-12-03"},
    {id:"e3",category:"Maintenance",description:"Salon equipment service",amount:"1800",paymentMethod:"cash",paidAt:"2026-12-02"}
  ],
  campaigns:[
    {id:"m1",name:"Winter Glow Offer",channel:"whatsapp",segment:{type:"all"},status:"draft",recipientsCount:0,createdAt:"2026-12-07"},
    {id:"m2",name:"VIP Thank You",channel:"email",segment:{type:"vip"},status:"scheduled",recipientsCount:28,scheduledAt:"2026-12-10T09:00:00+05:30"}
  ],
  tiers:[
    {id:"t1",name:"Bronze",minSpend:"0",minVisits:0,badgeColor:"#B77945",rewardDescription:"Welcome member"},
    {id:"t2",name:"Silver",minSpend:"5000",minVisits:3,badgeColor:"#87929F",rewardDescription:"5% service offer"},
    {id:"t3",name:"Gold",minSpend:"15000",minVisits:6,badgeColor:"#C79A35",rewardDescription:"10% service offer"},
    {id:"t4",name:"Diamond VIP",minSpend:"30000",minVisits:12,badgeColor:"#7D75C9",rewardDescription:"Priority booking"}
  ],
  team:[{id:"tm1",name:"Neha Singh",email:"neha@example.com",role:"staff",status:"active",branchName:"Main Branch"},{id:"tm2",name:"Rohit Sharma",email:"rohit@example.com",role:"receptionist",status:"active",branchName:"Main Branch"}],\n  history:[
    {id:"h1",customerName:"Ananya Sharma",serviceSummary:"Hair Spa",staffName:"Neha Singh",performedAt:"2026-12-04",notes:"Argan oil treatment"},
    {id:"h2",customerName:"Priya Verma",serviceSummary:"Signature Facial",staffName:"Pooja Das",performedAt:"2026-12-02",notes:"Hydration facial"},
    {id:"h3",customerName:"Meera Khan",serviceSummary:"Bridal Trial Makeup",staffName:"Simran Kaur",performedAt:"2026-11-18",notes:"Warm neutral look"}
  ]
};

const CONFIG = {
  customers:{title:"Customers",subtitle:"Build stronger relationships with a complete customer record.",endpoint:"/api/customers",key:"customers",search:"Search by customer name, phone or email",fields:[
    {name:"fullName",label:"Customer name",required:true},{name:"phone",label:"Mobile number",required:true},{name:"email",label:"Email",type:"email"},{name:"city",label:"City"},{name:"dateOfBirth",label:"Date of birth",type:"date"},{name:"anniversaryDate",label:"Anniversary",type:"date"},{name:"address",label:"Address",type:"textarea"},{name:"notes",label:"Customer notes",type:"textarea"}],columns:[["fullName","Customer"],["phone","Mobile"],["city","City"],["totalVisits","Visits"],["lifetimeSpend","Lifetime spend"],["loyaltyPoints","Points"]],primary:"fullName",createLabel:"Add customer"},
  services:{title:"Services & packages",subtitle:"Maintain your service menu, durations and pricing.",endpoint:"/api/services",key:"services",search:"Search services",fields:[
    {name:"name",label:"Service name",required:true},{name:"description",label:"Description",type:"textarea"},{name:"durationMinutes",label:"Duration (minutes)",type:"number",required:true},{name:"price",label:"Price (₹)",type:"number",required:true},{name:"taxRate",label:"Tax rate (%)",type:"number"}],columns:[["name","Service"],["description","Description"],["durationMinutes","Duration"],["price","Price"],["isActive","Status"]],primary:"name",createLabel:"Add service"},
  branches:{title:"Branches",subtitle:"Manage locations, branch contact information and operating footprint.",endpoint:"/api/branches",key:"branches",search:"Search branches",fields:[{name:"name",label:"Branch name",required:true},{name:"phone",label:"Phone"},{name:"email",label:"Email",type:"email"},{name:"address",label:"Address",type:"textarea"},{name:"city",label:"City"},{name:"state",label:"State"},{name:"postalCode",label:"Postal code"}],columns:[["name","Branch"],["city","City"],["state","State"],["phone","Phone"],["isDefault","Default"]],primary:"name",createLabel:"Add branch"},
  staff:{title:"Staff management",subtitle:"Manage team profiles, roles and commission settings.",endpoint:"/api/staff",key:"staff",search:"Search staff",fields:[
    {name:"displayName",label:"Staff name",required:true},{name:"phone",label:"Mobile number"},{name:"email",label:"Email",type:"email"},{name:"jobTitle",label:"Job title"},{name:"commissionRate",label:"Commission (%)",type:"number"}],columns:[["displayName","Name"],["jobTitle","Position"],["phone","Mobile"],["commissionRate","Commission"],["isActive","Status"]],primary:"displayName",createLabel:"Add staff"},
  inventory:{title:"Inventory",subtitle:"Track product quantities, pricing and low-stock items.",endpoint:"/api/inventory",key:"inventory",search:"Search products or SKU",fields:[
    {name:"name",label:"Product name",required:true},{name:"sku",label:"SKU"},{name:"category",label:"Category"},{name:"purchasePrice",label:"Purchase price",type:"number"},{name:"sellingPrice",label:"Selling price",type:"number"},{name:"minimumStock",label:"Low-stock threshold",type:"number"},{name:"openingStock",label:"Opening stock quantity",type:"number"},{name:"expiryDate",label:"Expiry date",type:"date"}],columns:[["name","Product"],["sku","SKU"],["category","Category"],["stockQuantity","In stock"],["minimumStock","Alert at"],["sellingPrice","Selling price"]],primary:"name",createLabel:"Add product"},
  expenses:{title:"Expenses",subtitle:"Record operating expenses to understand salon profitability.",endpoint:"/api/expenses",key:"expenses",search:"Search expenses",fields:[
    {name:"category",label:"Category",required:true},{name:"description",label:"Description",required:true},{name:"amount",label:"Amount (₹)",type:"number",required:true},{name:"paymentMethod",label:"Payment method",type:"select",options:["cash","upi","card","bank_transfer","online","other"]},{name:"paidAt",label:"Paid date & time",type:"datetime-local"}],columns:[["category","Category"],["description","Description"],["amount","Amount"],["paymentMethod","Payment"],["paidAt","Date"]],primary:"description",createLabel:"Add expense"},
  campaigns:{title:"Marketing campaigns",subtitle:"Create segmented festival, birthday and promotional messages.",endpoint:"/api/campaigns",key:"campaigns",search:"Search campaigns",fields:[
    {name:"name",label:"Campaign name",required:true},{name:"channel",label:"Channel",type:"select",options:["whatsapp","sms","email"]},{name:"subject",label:"Subject (email)"},{name:"message",label:"Message",type:"textarea",required:true},{name:"segmentType",label:"Audience",type:"select",options:["all","vip","inactive","birthday_month"]},{name:"templateName",label:"Approved WhatsApp template name"},{name:"templateLanguage",label:"Template language code"}],columns:[["name","Campaign"],["channel","Channel"],["status","Status"],["recipientsCount","Recipients"],["createdAt","Created"]],primary:"name",createLabel:"Create campaign"}
};

function cookieValue(name){
 return document.cookie.split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="))?.split("=").slice(1).join("=")||"";
}
async function api(path,options={}){
 const method=(options.method||"GET").toUpperCase();
 const headers={"Content-Type":"application/json",...(options.headers||{})};
 if(!["GET","HEAD","OPTIONS"].includes(method)){
  const csrf=cookieValue("salon_csrf");
  if(csrf)headers["X-CSRF-Token"]=decodeURIComponent(csrf);
 }
 const response=await fetch(path,{...options,method,headers,credentials:"include"});
 if(response.status===204)return null;
 const body=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(body.error?.message||`Request failed (${response.status})`);
 return body;
}
const money=(value)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(Number(value||0));
const dateText=(value)=>value?new Date(value).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"—";
const titleCase=(value)=>String(value??"—").replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase());
const initials=(name)=>String(name||"S").split(" ").slice(0,2).map(x=>x[0]).join("").toUpperCase();

function StatCard({label,value,change,icon,accent}){return <article className="stat-card"><div className="stat-card-top"><span className={`stat-icon ${accent||""}`}>{icon}</span><span className="stat-label">{label}</span></div><strong className="stat-value">{value}</strong><span className="stat-foot">{change}</span></article>}

function Modal({title,subtitle,onClose,children}){
 useEffect(()=>{const onKey=e=>e.key==="Escape"&&onClose();window.addEventListener("keydown",onKey);return()=>window.removeEventListener("keydown",onKey)},[onClose]);
 return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><section className="modal"><header className="modal-header"><div><h2>{title}</h2><p>{subtitle}</p></div><button className="icon-button" onClick={onClose} aria-label="Close">×</button></header>{children}</section></div>
}

function Field({field,value,onChange}){
 const common={id:field.name,name:field.name,value:value??"",onChange:e=>onChange(field.name,e.target.value),required:field.required,placeholder:field.placeholder||field.label};
 if(field.type==="textarea")return <label className="form-field"><span>{field.label}</span><textarea {...common} rows="3"/></label>;
 if(field.type==="select")return <label className="form-field"><span>{field.label}</span><select {...common}>{field.options.map(x=><option key={x} value={x}>{titleCase(x)}</option>)}</select></label>;
 return <label className="form-field"><span>{field.label}</span><input {...common} type={field.type||"text"} min={field.type==="number"?0:undefined} step={field.type==="number"?"any":undefined}/></label>;
}

function DataTable({columns,rows,primary,onView,onSend}){
 return <div className="table-wrap"><table><thead><tr>{columns.map(([key,label])=><th key={key}>{label}</th>)}<th className="actions-col">Action</th></tr></thead><tbody>
 {rows.length?rows.map((row,i)=><tr key={row.id||i}>{columns.map(([key])=><td key={key}>{key==="lifetimeSpend"||key==="amount"||key==="sellingPrice"||key==="price"?money(row[key]):key==="createdAt"||key==="lastVisitAt"||key==="paidAt"?dateText(row[key]):key==="isActive"?<span className={row[key]?"pill success":"pill muted-pill"}>{row[key]?"Active":"Inactive"}</span>:key==="status"?<span className={`pill ${String(row[key]).includes("paid")||row[key]==="confirmed"?"success":"neutral"}`}>{titleCase(row[key])}</span>:key==="loyaltyPoints"?<b>{row[key]??0}</b>:row[key]??"—"}</td>)}<td><button className="text-action" onClick={()=>onView?.(row)}>View details</button>{onSend&&row.status!=="sent"&&<button className="text-action" onClick={()=>onSend(row)}>Send</button>}</td></tr>):<tr><td colSpan={columns.length+1}><div className="table-empty"><span>✧</span><b>No records found</b><small>Add your first record to get started.</small></div></td></tr>}
 </tbody></table></div>
}

function GenericPage({config,rows,onCreate,onView,onSend,preview}){
 const [search,setSearch]=useState("");
 const filtered=rows.filter(row=>JSON.stringify(row).toLowerCase().includes(search.toLowerCase()));
 const [open,setOpen]=useState(false),[values,setValues]=useState({}),[saving,setSaving]=useState(false),[error,setError]=useState("");
 const close=()=>{setOpen(false);setValues({});setError("")};
 const submit=async e=>{
  e.preventDefault();setSaving(true);setError("");
  try{
   const payload={...values};
   if(config.key==="campaigns"){payload.segment={type:payload.segmentType||"all",templateName:payload.templateName||undefined,templateLanguage:payload.templateLanguage||"en"};delete payload.segmentType;delete payload.templateName;delete payload.templateLanguage}
   if(config.key==="expenses"&&payload.paidAt)payload.paidAt=new Date(payload.paidAt).toISOString();
   await onCreate(payload);close();
  }catch(err){setError(err.message)}
  finally{setSaving(false)}
 };
 return <div className="page-stack">
  <div className="page-heading"><div><div className="eyebrow">MANAGE YOUR BUSINESS</div><h1>{config.title}</h1><p>{config.subtitle}</p></div><button className="primary-button" onClick={()=>setOpen(true)}>＋ {config.createLabel}</button></div>
  {preview&&<div className="preview-inline"><span>◈</span> Preview mode — new records are temporary and will not be saved to the database.</div>}
  <section className="surface">
   <div className="surface-toolbar"><div className="search-box"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={config.search}/></div><span className="record-count">{filtered.length} records</span></div>
   <DataTable columns={config.columns} rows={filtered} primary={config.primary} onView={onView} onSend={onSend}/>
  </section>
  {open&&<Modal title={config.createLabel} subtitle="Enter the details below. Required fields are marked." onClose={close}>
   <form className="modal-form" onSubmit={submit}><div className="form-grid">{config.fields.map(field=><Field key={field.name} field={field} value={values[field.name]} onChange={(name,value)=>setValues(v=>({...v,[name]:value}))}/>)}</div>
    {error&&<div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={close}>Cancel</button><button className="primary-button" disabled={saving}>{saving?"Saving…":"Save record"}</button></div>
   </form>
  </Modal>}
 </div>
}

function AppointmentPage({rows,customers,staff,services,onCreate,onStatus,preview}){
 const [open,setOpen]=useState(false),[values,setValues]=useState({}),[selected,setSelected]=useState([]),[error,setError]=useState(""),[saving,setSaving]=useState(false);
 const submit=async e=>{
  e.preventDefault();setSaving(true);setError("");
  try{await onCreate({customerId:values.customerId,staffId:values.staffId||null,startAt:new Date(values.startAt).toISOString(),serviceIds:selected,notes:values.notes||""});setOpen(false);setValues({});setSelected([])}
  catch(err){setError(err.message)}finally{setSaving(false)}
 };
 return <div className="page-stack">
  <div className="page-heading"><div><div className="eyebrow">SCHEDULE & TEAM</div><h1>Appointments</h1><p>Book visits, assign staff and keep every service on schedule.</p></div><button className="primary-button" onClick={()=>setOpen(true)}>＋ New appointment</button></div>
  {preview&&<div className="preview-inline">◈ Preview mode — appointment changes are temporary.</div>}
  <div className="appointment-summary"><div><b>{rows.length}</b><span>Bookings shown</span></div><div><b>{rows.filter(x=>x.status==="confirmed").length}</b><span>Confirmed</span></div><div><b>{rows.filter(x=>x.status==="checked_in").length}</b><span>Checked in</span></div><div><b>{rows.filter(x=>x.status==="completed").length}</b><span>Completed</span></div></div>
  <section className="surface"><div className="surface-toolbar"><h3>Upcoming appointments</h3><span className="record-count">Latest 100</span></div>
   <div className="appointment-list">{rows.map(row=><article className="appointment-row" key={row.id}><div className="appointment-date"><b>{new Date(row.startAt).toLocaleDateString("en-IN",{day:"2-digit"})}</b><span>{new Date(row.startAt).toLocaleDateString("en-IN",{month:"short"})}</span></div><div className="appointment-info"><b>{row.customerName||"Customer"}</b><span>{row.serviceName||"Salon service"} · {row.staffName||"Staff to assign"}</span><small>{new Date(row.startAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}</small></div><span className={`pill ${row.status==="confirmed"||row.status==="completed"?"success":"neutral"}`}>{titleCase(row.status)}</span><select className="compact-select" value={row.status} onChange={e=>onStatus(row.id,e.target.value)}><option value="requested">Requested</option><option value="confirmed">Confirmed</option><option value="checked_in">Checked in</option><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option><option value="no_show">No show</option></select></article>)}
    {!rows.length&&<div className="table-empty"><span>▣</span><b>No appointments yet</b><small>Create an appointment to begin.</small></div>}
   </div>
  </section>
  {open&&<Modal title="Create appointment" subtitle="Choose a customer, service and time slot." onClose={()=>setOpen(false)}>
   <form className="modal-form" onSubmit={submit}><div className="form-grid">
    <label className="form-field full"><span>Customer *</span><select required value={values.customerId||""} onChange={e=>setValues(v=>({...v,customerId:e.target.value}))}><option value="">Select customer</option>{customers.map(c=><option key={c.id} value={c.id}>{c.fullName} · {c.phone}</option>)}</select></label>
    <label className="form-field"><span>Staff member</span><select value={values.staffId||""} onChange={e=>setValues(v=>({...v,staffId:e.target.value}))}><option value="">Unassigned</option>{staff.map(s=><option key={s.id} value={s.id}>{s.displayName}</option>)}</select></label>
    <label className="form-field"><span>Date & time *</span><input required type="datetime-local" value={values.startAt||""} onChange={e=>setValues(v=>({...v,startAt:e.target.value}))}/></label>
    <div className="form-field full"><span>Services *</span><div className="check-list">{services.map(s=><label key={s.id}><input type="checkbox" checked={selected.includes(s.id)} onChange={e=>setSelected(v=>e.target.checked?[...v,s.id]:v.filter(x=>x!==s.id))}/><span>{s.name}</span><b>{money(s.price)}</b></label>)}</div></div>
    <label className="form-field full"><span>Notes</span><textarea rows="2" value={values.notes||""} onChange={e=>setValues(v=>({...v,notes:e.target.value}))}/></label>
   </div>{error&&<div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setOpen(false)}>Cancel</button><button className="primary-button" disabled={saving||!selected.length}>{saving?"Saving…":"Create booking"}</button></div></form>
  </Modal>}
 </div>
}

function BillingPage({rows,customers,services,onCreate,preview}){
 const [open,setOpen]=useState(false),[values,setValues]=useState({}),[error,setError]=useState("");
 const [serviceId,setServiceId]=useState(""),[method,setMethod]=useState("cash");
 const selected=services.find(s=>s.id===serviceId);
 const submit=async e=>{
  e.preventDefault();setError("");
  if(!selected){setError("Please choose a service.");return}
  try{
   await onCreate({customerId:values.customerId,discountAmount:Number(values.discountAmount||0),notes:values.notes||"",
    items:[{description:selected.name,serviceId:selected.id,quantity:1,unitPrice:Number(selected.price),discountAmount:0,taxRate:Number(selected.taxRate||0)}],
    payment:values.amountPaid?{method,amount:Number(values.amountPaid)}:undefined});
   setOpen(false);setValues({});setServiceId("");
  }catch(err){setError(err.message)}
 };
 const due=rows.reduce((sum,x)=>sum+Number(x.balanceDue||0),0);
 return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">REVENUE & CHECKOUT</div><h1>Billing & payments</h1><p>Create invoices, record collections and follow outstanding balances.</p></div><button className="primary-button" onClick={()=>setOpen(true)}>＋ Create invoice</button></div>
  {preview&&<div className="preview-inline">◈ Preview mode — invoices are not persisted or charged.</div>}
  <div className="appointment-summary"><div><b>{rows.length}</b><span>Invoices</span></div><div><b>{money(rows.reduce((s,x)=>s+Number(x.totalAmount||0),0))}</b><span>Invoiced value</span></div><div><b>{money(rows.reduce((s,x)=>s+Number(x.amountPaid||0),0))}</b><span>Collected</span></div><div><b>{money(due)}</b><span>Outstanding</span></div></div>
  <section className="surface"><div className="surface-toolbar"><h3>Recent invoices</h3><span className="record-count">{rows.length} records</span></div><DataTable columns={[["invoiceNumber","Invoice"],["customerName","Customer"],["totalAmount","Total"],["amountPaid","Paid"],["balanceDue","Balance"],["status","Status"],["createdAt","Date"]]} rows={rows} onView={()=>{}}/></section>
  {open&&<Modal title="Create invoice" subtitle="Select a customer and a service to calculate the bill." onClose={()=>setOpen(false)}><form className="modal-form" onSubmit={submit}><div className="form-grid">
   <label className="form-field full"><span>Customer *</span><select required value={values.customerId||""} onChange={e=>setValues(v=>({...v,customerId:e.target.value}))}><option value="">Select customer</option>{customers.map(c=><option key={c.id} value={c.id}>{c.fullName}</option>)}</select></label>
   <label className="form-field full"><span>Service *</span><select value={serviceId} required onChange={e=>setServiceId(e.target.value)}><option value="">Select service</option>{services.map(s=><option key={s.id} value={s.id}>{s.name} · {money(s.price)}</option>)}</select></label>
   <label className="form-field"><span>Discount (₹)</span><input type="number" min="0" value={values.discountAmount||""} onChange={e=>setValues(v=>({...v,discountAmount:e.target.value}))}/></label>
   <label className="form-field"><span>Amount received (₹)</span><input type="number" min="0" value={values.amountPaid||""} onChange={e=>setValues(v=>({...v,amountPaid:e.target.value}))}/></label>
   <label className="form-field"><span>Payment method</span><select value={method} onChange={e=>setMethod(e.target.value)}>{["cash","upi","card","bank_transfer","online","other"].map(x=><option key={x}>{x}</option>)}</select></label>
   <label className="form-field full"><span>Notes</span><textarea rows="2" value={values.notes||""} onChange={e=>setValues(v=>({...v,notes:e.target.value}))}/></label>
   {selected&&<div className="invoice-total full"><span>Estimated total</span><b>{money(Math.max(0,Number(selected.price)-Number(values.discountAmount||0)))}</b></div>}
  </div>{error&&<div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setOpen(false)}>Cancel</button><button className="primary-button">Create invoice</button></div></form></Modal>}
 </div>
}

function LoyaltyPage({customers,tiers,onAdjust,preview}){
 const ranked=[...customers].sort((a,b)=>Number(b.lifetimeSpend||0)-Number(a.lifetimeSpend||0));
 const [selected,setSelected]=useState(null),[points,setPoints]=useState(""),[description,setDescription]=useState("");
 const badgeFor=(c)=>[...tiers].sort((a,b)=>Number(b.minSpend)-Number(a.minSpend)).find(t=>Number(c.lifetimeSpend||0)>=Number(t.minSpend||0))||tiers[0];
 return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">RECOGNIZE YOUR BEST CUSTOMERS</div><h1>Loyalty & rewards</h1><p>Celebrate repeat visits, reward spending and identify top customers.</p></div></div>{preview&&<div className="preview-inline">◈ Demo data only. Tier rules are examples until configured by the salon.</div>}
  <div className="tier-grid">{tiers.map(t=><article className="tier-card" key={t.id}><div className="tier-gem" style={{background:t.badgeColor}}>✦</div><div><b>{t.name}</b><span>From {money(t.minSpend)} spend</span></div><small>{t.rewardDescription||"Loyalty reward"}</small></article>)}</div>
  <section className="surface"><div className="surface-toolbar"><div><h3>Top loyal customers</h3><p>Ranked by customer lifetime spend.</p></div><span className="record-count">Top {ranked.length}</span></div><div className="loyalty-list">{ranked.map((c,i)=>{const tier=badgeFor(c);return <article className="loyalty-row" key={c.id}><span className="rank-number">{String(i+1).padStart(2,"0")}</span><div className="avatar soft">{initials(c.fullName)}</div><div className="loyalty-person"><b>{c.fullName}</b><span>{c.totalVisits||0} visits · {c.loyaltyPoints||0} points</span></div><span className="tier-badge" style={{color:tier?.badgeColor,borderColor:tier?.badgeColor}}>{tier?.name||"Member"}</span><b className="loyalty-spend">{money(c.lifetimeSpend)}</b><button className="text-action" onClick={()=>{setSelected(c);setPoints("");setDescription("")}}>Adjust points</button></article>})}</div></section>
  {selected&&<Modal title={`Adjust rewards · ${selected.fullName}`} subtitle="Positive points add rewards; negative points redeem points." onClose={()=>setSelected(null)}><form className="modal-form" onSubmit={async e=>{e.preventDefault();await onAdjust(selected.id,{points:Number(points),description});setSelected(null)}}><div className="form-grid"><label className="form-field"><span>Points (+/-)</span><input type="number" value={points} onChange={e=>setPoints(e.target.value)} required/></label><label className="form-field"><span>Description</span><input value={description} onChange={e=>setDescription(e.target.value)} required/></label></div><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setSelected(null)}>Cancel</button><button className="primary-button">Save adjustment</button></div></form></Modal>}
 </div>
}

function TeamPage({members,branches,onInvite,onUpdate,preview}){
 const [open,setOpen]=useState(false),[values,setValues]=useState({role:"staff"}),[error,setError]=useState(""),[invite,setInvite]=useState(null),[saving,setSaving]=useState(false);
 const submit=async e=>{e.preventDefault();setSaving(true);setError("");try{const result=await onInvite(values);setInvite(result);setValues({role:"staff"});setOpen(false)}catch(err){setError(err.message)}finally{setSaving(false)}};
 return <div className="page-stack">
  <div className="page-heading"><div><div className="eyebrow">PEOPLE & PERMISSIONS</div><h1>Team & access</h1><p>Invite your team, assign salon roles and control workspace access.</p></div><button className="primary-button" onClick={()=>setOpen(true)}>＋ Invite team member</button></div>
  {preview&&<div className="preview-inline">◈ Preview only — invitations are not sent and access changes are temporary.</div>}
  {invite&&<section className="surface invite-result"><div><b>Invitation link created</b><span>Share this one-time link with the invited person. It expires after seven days.</span></div><input readOnly value={invite.inviteUrl||"Preview mode: no invitation link created"}/>{invite.inviteUrl&&<button className="secondary-button" onClick={()=>navigator.clipboard?.writeText(invite.inviteUrl)}>Copy link</button>}<button className="icon-button" onClick={()=>setInvite(null)}>×</button></section>}
  <section className="surface"><div className="surface-toolbar"><div><h3>Workspace members</h3><p>Role-based access applies on the server, not only in the interface.</p></div><span className="record-count">{members.length} members</span></div>
   <div className="team-list">{members.map(m=><article className="team-row" key={m.id}><div className="avatar soft">{initials(m.name)}</div><div className="team-person"><b>{m.name}</b><span>{m.email}</span></div><span className="team-branch">{m.branchName||"All branches"}</span><select value={m.role} disabled={m.role==="owner"||preview} onChange={e=>onUpdate(m.id,{role:e.target.value})}><option value="owner">Owner</option><option value="admin">Admin</option><option value="manager">Manager</option><option value="receptionist">Receptionist</option><option value="staff">Staff</option></select><select value={m.status} disabled={m.role==="owner"||preview} onChange={e=>onUpdate(m.id,{status:e.target.value})}><option value="active">Active</option><option value="suspended">Suspended</option></select></article>)}
    {!members.length&&<div className="table-empty"><span>♟</span><b>No team members yet</b><small>Invite your first team member.</small></div>}
   </div>
  </section>
  {open&&<Modal title="Invite team member" subtitle="Create a secure one-time invitation link." onClose={()=>setOpen(false)}><form className="modal-form" onSubmit={submit}><div className="form-grid">
   <label className="form-field full"><span>Email address *</span><input required type="email" value={values.email||""} onChange={e=>setValues(v=>({...v,email:e.target.value}))} placeholder="team@salon.com"/></label>
   <label className="form-field"><span>Role *</span><select value={values.role} onChange={e=>setValues(v=>({...v,role:e.target.value}))}><option value="staff">Staff</option><option value="receptionist">Receptionist</option><option value="manager">Manager</option><option value="admin">Admin</option></select></label>
   <label className="form-field"><span>Branch</span><select value={values.branchId||""} onChange={e=>setValues(v=>({...v,branchId:e.target.value||null}))}><option value="">All / not assigned</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
  </div>{error&&<div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setOpen(false)}>Cancel</button><button className="primary-button" disabled={saving}>{saving?"Creating…":"Create invitation"}</button></div></form></Modal>}
 </div>
}

function InviteAcceptPage({onComplete}){
 const token=new URLSearchParams(window.location.search).get("invite")||"";
 const [values,setValues]=useState({name:"",password:"",currentPassword:""}),[error,setError]=useState(""),[success,setSuccess]=useState(""),[loading,setLoading]=useState(false);
 const submit=async e=>{e.preventDefault();setLoading(true);setError("");try{const r=await api("/api/team/accept-invitation",{method:"POST",body:JSON.stringify({token,...values})});setSuccess(r.data.message);setTimeout(onComplete,1200)}catch(err){setError(err.message)}finally{setLoading(false)}};
 return <div className="invite-accept-shell"><div className="invite-accept-card"><div className="brand-mark">S</div><div className="eyebrow">SALON CRM · TEAM ACCESS</div><h1>Accept your invitation</h1><p>Complete your account details to join the salon workspace.</p><form className="auth-form" onSubmit={submit}><label className="form-field"><span>Your name</span><input required value={values.name} onChange={e=>setValues(v=>({...v,name:e.target.value}))}/></label><label className="form-field"><span>Create password (10+ characters)</span><input required minLength="10" type="password" value={values.password} onChange={e=>setValues(v=>({...v,password:e.target.value}))}/></label><label className="form-field"><span>Current password (only if you already have an account)</span><input type="password" value={values.currentPassword} onChange={e=>setValues(v=>({...v,currentPassword:e.target.value}))}/></label>{error&&<div className="form-error">{error}</div>}{success&&<div className="success-message">{success}</div>}<button className="primary-button auth-submit" disabled={loading||!token}>{loading?"Accepting…":"Accept invitation"}</button></form></div></div>
}

function PackagesPage({services,packages,onCreate,preview}){
 const [open,setOpen]=useState(false),[values,setValues]=useState({}),[selected,setSelected]=useState([]),[error,setError]=useState("");
 const submit=async e=>{
  e.preventDefault();setError("");
  try{await onCreate({name:values.name,description:values.description||"",price:Number(values.price),validityDays:values.validityDays?Number(values.validityDays):undefined,serviceIds:selected});setOpen(false);setValues({});setSelected([])}
  catch(err){setError(err.message)}
 };
 return <div className="page-stack">
  <div className="page-heading"><div><div className="eyebrow">SELL SERVICES TOGETHER</div><h1>Packages & memberships</h1><p>Bundle salon services into prepaid packages with a defined validity period.</p></div><button className="primary-button" onClick={()=>setOpen(true)}>＋ Create package</button></div>
  {preview&&<div className="preview-inline">◈ Preview packages are examples only and are not saved.</div>}
  <div className="package-grid">{packages.map(pkg=><article className="package-card" key={pkg.id}><div className="package-icon">✦</div><div className="package-card-head"><span className="pill neutral">SERVICE PACKAGE</span><b>{money(pkg.price)}</b></div><h3>{pkg.name}</h3><p>{pkg.description||"A curated salon service bundle."}</p><div className="package-validity"><span>Validity</span><b>{pkg.validityDays?pkg.validityDays+" days":"No expiry set"}</b></div></article>)}
   {!packages.length&&<div className="table-empty"><span>◈</span><b>No packages created</b><small>Create your first service bundle.</small></div>}
  </div>
  {open&&<Modal title="Create service package" subtitle="Choose the services included in this package." onClose={()=>setOpen(false)}><form className="modal-form" onSubmit={submit}><div className="form-grid">
   <label className="form-field full"><span>Package name *</span><input required value={values.name||""} onChange={e=>setValues(v=>({...v,name:e.target.value}))}/></label>
   <label className="form-field full"><span>Description</span><textarea rows="2" value={values.description||""} onChange={e=>setValues(v=>({...v,description:e.target.value}))}/></label>
   <label className="form-field"><span>Package price (₹) *</span><input required type="number" min="0" value={values.price||""} onChange={e=>setValues(v=>({...v,price:e.target.value}))}/></label>
   <label className="form-field"><span>Validity (days)</span><input type="number" min="1" value={values.validityDays||""} onChange={e=>setValues(v=>({...v,validityDays:e.target.value}))}/></label>
   <div className="form-field full"><span>Included services *</span><div className="check-list">{services.map(service=><label key={service.id}><input type="checkbox" checked={selected.includes(service.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,service.id]:old.filter(id=>id!==service.id))}/><span>{service.name}</span><b>{money(service.price)}</b></label>)}</div></div>
  </div>{error&&<div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setOpen(false)}>Cancel</button><button className="primary-button" disabled={!selected.length}>Save package</button></div></form></Modal>}
 </div>
}

function CustomerConsentManager({customer,preview}){
 const channels=["whatsapp","sms","email","photo_storage"];
 const [consents,setConsents]=useState({}),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  if(preview){setConsents({whatsapp:true,sms:false,email:true,photo_storage:false});setLoading(false);return}
  api(`/api/consents/customers/${customer.id}`).then(r=>{
   if(!active)return;const next={};for(const item of r.data)next[item.channel]=Boolean(item.grantedAt&&!item.revokedAt);setConsents(next);
  }).catch(err=>{if(active)setError(err.message)}).finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[customer.id,preview]);
 const toggle=async channel=>{
  const granted=!consents[channel];setConsents(old=>({...old,[channel]:granted}));
  if(preview)return;
  try{await api(`/api/consents/customers/${customer.id}`,{method:"PUT",body:JSON.stringify({channel,granted,source:"salon_crm"})})}
  catch(err){setConsents(old=>({...old,[channel]:!granted}));setError(err.message)}
 };
 return <div className="consent-panel"><div className="consent-title"><div><b>Customer communication & photo consent</b><span>Use consent status before marketing messages or storing photos.</span></div><span className="pill neutral">{loading?"Loading":"Consent records"}</span></div>
  {error&&<div className="form-error">{error}</div>}
  <div className="consent-options">{channels.map(channel=><label key={channel}><span><b>{titleCase(channel)}</b><small>{channel==="photo_storage"?"Before/after photo storage":`Marketing and updates through ${channel}`}</small></span><input type="checkbox" checked={Boolean(consents[channel])} disabled={loading} onChange={()=>toggle(channel)}/></label>)}</div>
  {preview&&<small className="consent-note">Example consent values only — preview changes are temporary.</small>}
 </div>
}

function Dashboard({data,appointments,customers,services,preview,onNavigate}){
 const gross=Number(data?.revenue??22000),expenses=Number(data?.expenses??14500);
 const max=Math.max(1,...[4500,6200,3900,7500,5100,8900].map(Number));
 const bars=[4500,6200,3900,7500,5100,8900];
 return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">SALON MANAGEMENT</div><h1>Good morning, welcome back</h1><p>Here is what is happening in your salon today.</p></div><button className="secondary-button" onClick={()=>onNavigate("appointments")}>View calendar ↗</button></div>
  {preview&&<div className="preview-inline"><span>◈</span> Preview workspace — figures below are sample data, not live business results.</div>}
  <div className="stat-grid"><StatCard label="Total customers" value={data?.customers??customers.length} change="Customer records" icon="♙" accent="pink"/><StatCard label="Appointments" value={data?.bookings??appointments.length} change="Selected period" icon="▣" accent="lavender"/><StatCard label="Revenue collected" value={money(gross)} change="Based on completed payments" icon="₹" accent="green"/><StatCard label="Operating surplus" value={money(gross-expenses)} change="Revenue less recorded expenses" icon="↗" accent="gold"/></div>
  <div className="dashboard-grid"><section className="surface chart-surface"><div className="surface-toolbar"><div><h3>Revenue overview</h3><p>Illustrative six-period trend</p></div><span className="pill neutral">Sample trend</span></div><div className="chart-bars">{bars.map((value,i)=><div className="chart-column" key={i}><div className="chart-bar" style={{height:`${value/max*100}%`}}/><span>{["Jul","Aug","Sep","Oct","Nov","Dec"][i]}</span></div>)}</div><div className="chart-legend"><span><i/> Revenue collections</span><small>Connect database for actual report data</small></div></section>
   <section className="surface"><div className="surface-toolbar"><div><h3>Upcoming appointments</h3><p>Next scheduled customer visits</p></div><button className="text-action" onClick={()=>onNavigate("appointments")}>View all</button></div><div className="mini-appointments">{appointments.slice(0,4).map(a=><div className="mini-appointment" key={a.id}><div className="mini-time">{new Date(a.startAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}</div><div><b>{a.customerName||"Customer"}</b><span>{a.serviceName||"Beauty service"}</span></div><span className="mini-dot"/></div>)}</div></section>
  </div>
  <div className="dashboard-grid lower-grid"><section className="surface"><div className="surface-toolbar"><div><h3>Popular services</h3><p>Service menu at a glance</p></div><button className="text-action" onClick={()=>onNavigate("services")}>Manage</button></div><div className="popular-list">{services.slice(0,4).map((s,i)=><div key={s.id} className="popular-item"><span className="popular-index">0{i+1}</span><div><b>{s.name}</b><span>{s.durationMinutes} min</span></div><strong>{money(s.price)}</strong></div>)}</div></section>
   <section className="surface"><div className="surface-toolbar"><div><h3>Quick actions</h3><p>Common salon tasks</p></div></div><div className="quick-grid">{[["＋","Add customer","customers"],["▣","Book appointment","appointments"],["₹","Create invoice","billing"],["✉","New campaign","campaigns"]].map(([icon,label,page])=><button key={page} className="quick-action" onClick={()=>onNavigate(page)}><span>{icon}</span><b>{label}</b><i>↗</i></button>)}</div></section>
  </div>
 </div>
}

function AuthGate({onPreview,onLogin,onRegister,dbReady}){
 const [tab,setTab]=useState("login"),[values,setValues]=useState({}),[error,setError]=useState(""),[loading,setLoading]=useState(false);
 const submit=async e=>{e.preventDefault();setLoading(true);setError("");try{await (tab==="login"?onLogin(values):onRegister(values))}catch(err){setError(err.message)}finally{setLoading(false)}};
 return <div className="auth-shell"><div className="auth-art"><div className="auth-brand"><span className="brand-mark">S</span><b>Salon CRM</b></div><div className="auth-message"><span className="eyebrow">SALON & BEAUTY BUSINESS SUITE</span><h1>Thoughtful care.<br/>Beautifully managed.</h1><p>One workspace for customer relationships, appointments, services, loyalty and business growth.</p><div className="auth-points"><span>✦ Customer-first CRM</span><span>✦ Smart loyalty & rewards</span><span>✦ Salon operations, in one place</span></div></div><div className="auth-art-note">Designed for independent salons and growing beauty brands.</div></div>
  <div className="auth-panel"><div className="auth-card"><div className="eyebrow">WELCOME TO YOUR WORKSPACE</div><h2>{tab==="login"?"Sign in to your salon":"Create your salon workspace"}</h2><p className="auth-muted">{tab==="login"?"Access your customers, bookings and reports.":"Start managing your salon business in one place."}</p>
   <div className="auth-tabs"><button className={tab==="login"?"selected":""} onClick={()=>{setTab("login");setError("")}}>Sign in</button><button className={tab==="register"?"selected":""} onClick={()=>{setTab("register");setError("")}}>Create account</button></div>
   <form className="auth-form" onSubmit={submit}>
    {tab==="register"&&<><label className="form-field"><span>Your name</span><input required value={values.ownerName||""} onChange={e=>setValues(v=>({...v,ownerName:e.target.value}))} placeholder="e.g. Aditi Sharma"/></label><label className="form-field"><span>Salon / business name</span><input required value={values.businessName||""} onChange={e=>setValues(v=>({...v,businessName:e.target.value}))} placeholder="Your business name"/></label><label className="form-field"><span>Mobile number</span><input value={values.phone||""} onChange={e=>setValues(v=>({...v,phone:e.target.value}))} placeholder="+91"/></label></>}
    <label className="form-field"><span>Email address</span><input type="email" required value={values.email||""} onChange={e=>setValues(v=>({...v,email:e.target.value}))} placeholder="you@business.com"/></label>
    <label className="form-field"><span>Password</span><input type="password" required minLength={tab==="register"?10:1} value={values.password||""} onChange={e=>setValues(v=>({...v,password:e.target.value}))} placeholder={tab==="register"?"At least 10 characters":"Your password"}/></label>
    {error&&<div className="form-error">{error}</div>}
    <button className="primary-button auth-submit" disabled={loading}>{loading?"Please wait…":tab==="login"?"Sign in":"Create workspace"}</button>
   </form>
   <div className="auth-divider"><span>OR</span></div>
   <button className="secondary-button preview-button" onClick={onPreview}>Explore preview workspace <span>↗</span></button>
   <small className="auth-foot">{dbReady?"Your database is connected. Sign in to continue.":"Database connection is reserved for final integration. Preview mode lets you explore the interface."}</small>
  </div></div></div>
}

export default function App(){
 const initialInviteToken=new URLSearchParams(window.location.search).get("invite");\n const [mode,setMode]=useState(initialInviteToken?"invite":"checking"),[activePage,setActivePage]=useState("dashboard"),[user,setUser]=useState(null);
 const [dbReady,setDbReady]=useState(false),[records,setRecords]=useState(MOCK),[dashboardData,setDashboardData]=useState(null);
 const [notice,setNotice]=useState(""),[loading,setLoading]=useState(false),[selectedRow,setSelectedRow]=useState(null);
 const preview=mode==="preview";

 const loadLive=useCallback(async()=>{
  const endpoints={customers:"/api/customers",services:"/api/services",packages:"/api/services/packages",staff:"/api/staff",branches:"/api/branches",appointments:"/api/appointments",invoices:"/api/invoices",inventory:"/api/inventory",expenses:"/api/expenses",campaigns:"/api/campaigns",tiers:"/api/loyalty/tiers",history:"/api/service-records",leaderboard:"/api/loyalty/leaderboard",team:"/api/team"};
  const results=await Promise.all(Object.entries(endpoints).map(async([key,path])=>{
   try{const r=await api(path);return[key,r?.data??[]]}catch{return[key,null]}
  }));
  setRecords(old=>{const next={...old};for(const [key,value] of results)if(value!==null)next[key]=value;return next});
  try{const r=await api("/api/reports/dashboard");setDashboardData(r.data)}catch{}
 },[]);

 useEffect(()=>{
  let active=true;
  (async()=>{
   try{
    const health=await api("/api/health");
    if(!active)return;
    setDbReady(Boolean(health.databaseConfigured));
    if(health.databaseConfigured){
     try{const me=await api("/api/auth/me");if(active){setUser(me.data);setMode("live");await loadLive();return}}
     catch{}
    }
    if(active)setMode("gate");
   }catch{if(active)setMode("gate")}
  })();
  return()=>{active=false};
 },[loadLive]);

 const startPreview=()=>{setRecords(MOCK);setDashboardData(null);setUser({user:{name:"Preview owner",email:"preview@salon.local"},organization:{name:"Sample Salon",slug:"sample-salon"},role:"owner"});setMode("preview");setNotice("You are exploring sample data. Preview changes are temporary.");};
 const login=async values=>{const r=await api("/api/auth/login",{method:"POST",body:JSON.stringify(values)});setUser(r.data);setMode("live");await loadLive()};
 const register=async values=>{const r=await api("/api/auth/register",{method:"POST",body:JSON.stringify(values)});setUser(r.data);setMode("live");await loadLive()};
 const logout=async()=>{if(!preview){await api("/api/auth/logout",{method:"POST"}).catch(()=>{})}setUser(null);setMode("gate");setActivePage("dashboard")};

 const refreshCurrent=async()=>{if(preview)return;await loadLive()};
 const createRecord=async(key,payload,path)=>{
  if(preview){
   const item={id:`preview-${Date.now()}`,...payload,createdAt:new Date().toISOString(),isActive:true,totalVisits:0,lifetimeSpend:"0",loyaltyPoints:0};
   setRecords(old=>({...old,[key]:[item,...(old[key]||[])]}));
   setNotice("Preview record added temporarily. It is not saved to a database.");
   return item;
  }
  const r=await api(path,{method:"POST",body:JSON.stringify(payload)});
  await refreshCurrent();setNotice("Record saved successfully.");return r.data;
 };

 const sendCampaign=async(row)=>{\n  if(preview){setNotice("Preview mode: no message was sent. Connect WhatsApp Business and customer opt-ins during final integration.");return;}\n  try{const result=await api(`/api/campaigns/${row.id}/send`,{method:"POST",body:JSON.stringify({})});await loadLive();setNotice(`Campaign processed: ${result.data.sent} sent, ${result.data.failed} failed.`)}catch(error){setNotice(error.message)}\n };\n const updateAppointmentStatus=async(id,status)=>{
  if(preview){setRecords(old=>({...old,appointments:old.appointments.map(a=>a.id===id?{...a,status}:a)}));setNotice("Preview appointment status updated.");return}
  await api(`/api/appointments/${id}/status`,{method:"PATCH",body:JSON.stringify({status})});await loadLive();
 };

 const adjustPoints=async(customerId,payload)=>{
  if(preview){setRecords(old=>({...old,customers:old.customers.map(c=>c.id===customerId?{...c,loyaltyPoints:Number(c.loyaltyPoints||0)+payload.points}:c)}));setNotice("Preview points adjusted temporarily.");return}
  await api(`/api/loyalty/customers/${customerId}/adjust`,{method:"POST",body:JSON.stringify(payload)});await loadLive();
 };

 if(mode==="invite")return <InviteAcceptPage onComplete={()=>{window.history.replaceState({}, "", window.location.pathname);setMode("gate")}}/>;\n if(mode==="checking")return <div className="boot-screen"><div className="boot-logo">S</div><b>Salon CRM</b><span>Preparing your workspace…</span></div>;
 if(mode==="gate")return <AuthGate dbReady={dbReady} onPreview={startPreview} onLogin={login} onRegister={register}/>;

 const rows=records[activePage]||[];
 const activeNav=NAV.find(x=>x.id===activePage);
 const pageConfig=CONFIG[activePage];
 const handleCreate=async payload=>{
  if(activePage==="customers")return createRecord("customers",payload,"/api/customers");
  if(activePage==="services")return createRecord("services",{...payload,durationMinutes:Number(payload.durationMinutes),price:Number(payload.price),taxRate:Number(payload.taxRate||0)},"/api/services");
  if(activePage==="staff")return createRecord("staff",{...payload,commissionRate:Number(payload.commissionRate||0)},"/api/staff");
  if(activePage==="branches")return createRecord("branches",payload,"/api/branches");
  if(activePage==="inventory")return createRecord("inventory",{...payload,purchasePrice:Number(payload.purchasePrice||0),sellingPrice:Number(payload.sellingPrice||0),minimumStock:Number(payload.minimumStock||0),openingStock:Number(payload.openingStock||0)},"/api/inventory");
  if(activePage==="expenses")return createRecord("expenses",{...payload,amount:Number(payload.amount)},"/api/expenses");
  if(activePage==="campaigns")return createRecord("campaigns",payload,"/api/campaigns");
 };

 const createAppointment=async payload=>{
  if(preview){
   const customer=records.customers.find(c=>c.id===payload.customerId),member=records.staff.find(s=>s.id===payload.staffId),items=records.services.filter(s=>payload.serviceIds.includes(s.id));
   const item={id:`preview-${Date.now()}`,customerName:customer?.fullName||"Customer",staffName:member?.displayName||"Unassigned",serviceName:items.map(s=>s.name).join(", "),startAt:payload.startAt,status:"confirmed"};
   setRecords(old=>({...old,appointments:[item,...old.appointments]}));setNotice("Preview booking created temporarily.");return;
  }
  await api("/api/appointments",{method:"POST",body:JSON.stringify(payload)});await loadLive();setNotice("Appointment created.");
 };
 const createInvoice=async payload=>{
  if(preview){
   const customer=records.customers.find(c=>c.id===payload.customerId),item=payload.items[0];
   const total=Number(item.unitPrice)-Number(payload.discountAmount||0),paid=Number(payload.payment?.amount||0);
   const invoice={id:`preview-${Date.now()}`,invoiceNumber:`PREVIEW-${Date.now().toString().slice(-5)}`,customerName:customer?.fullName,totalAmount:String(total),amountPaid:String(paid),balanceDue:String(Math.max(0,total-paid)),status:paid>=total?"paid":paid?"partially_paid":"issued",createdAt:new Date().toISOString()};
   setRecords(old=>({...old,invoices:[invoice,...old.invoices]}));setNotice("Preview invoice created. No payment was collected.");return;
  }
  await api("/api/invoices",{method:"POST",body:JSON.stringify(payload)});await loadLive();setNotice("Invoice created.");
 };

 const content=()=>{
  if(activePage==="dashboard")return <Dashboard data={dashboardData} appointments={records.appointments} customers={records.customers} services={records.services} preview={preview} onNavigate={setActivePage}/>;
  if(pageConfig)return <GenericPage config={pageConfig} rows={rows} preview={preview} onCreate={handleCreate} onView={setSelectedRow} onSend={activePage==="campaigns"?sendCampaign:undefined}/>;
  if(activePage==="packages")return <PackagesPage packages={records.packages} services={records.services} preview={preview} onCreate={async payload=>{if(preview){setRecords(old=>({...old,packages:[{id:"preview-"+Date.now(),...payload},...old.packages]}));setNotice("Preview package added temporarily.");return;}await api("/api/services/packages",{method:"POST",body:JSON.stringify(payload)});await loadLive();setNotice("Package created.");}}/>;
  if(activePage==="team")return <TeamPage members={records.team} branches={records.branches||[]} preview={preview} onInvite={async payload=>{if(preview){setNotice("Preview mode: no invitation is sent.");return {inviteUrl:""}}const r=await api("/api/team/invitations",{method:"POST",body:JSON.stringify(payload)});await loadLive();return r.data}} onUpdate={async(id,payload)=>{if(preview){setNotice("Preview mode: access changes are temporary.");return}await api(`/api/team/${id}`,{method:"PATCH",body:JSON.stringify(payload)});await loadLive()}}/>;\n  if(activePage==="appointments")return <AppointmentPage rows={records.appointments} customers={records.customers} staff={records.staff} services={records.services} preview={preview} onCreate={createAppointment} onStatus={updateAppointmentStatus}/>;
  if(activePage==="billing")return <BillingPage rows={records.invoices} customers={records.customers} services={records.services} preview={preview} onCreate={createInvoice}/>;
  if(activePage==="loyalty")return <LoyaltyPage customers={records.customers} tiers={records.tiers} preview={preview} onAdjust={adjustPoints}/>;
  if(activePage==="history")return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">CUSTOMER EXPERIENCE</div><h1>Service history</h1><p>A chronological record of completed salon work and customer preferences.</p></div></div>{preview&&<div className="preview-inline">◈ Showing sample completed services.</div>}<section className="surface"><DataTable columns={[["customerName","Customer"],["serviceSummary","Service performed"],["staffName","Staff"],["performedAt","Date"],["notes","Notes"]]} rows={records.history}/></section></div>;
  if(activePage==="reports")return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">BUSINESS INTELLIGENCE</div><h1>Reports & analytics</h1><p>Understand revenue, customer retention and operating performance.</p></div></div>{preview&&<div className="preview-inline">◈ Preview analytics use example figures only.</div>}<div className="stat-grid"><StatCard label="Revenue" value={money(dashboardData?.revenue??22000)} change="Payments received" icon="₹"/><StatCard label="Expenses" value={money(dashboardData?.expenses??14500)} change="Recorded operating expenses" icon="↘"/><StatCard label="Operating surplus" value={money(dashboardData?.estimatedOperatingSurplus??7500)} change="Revenue less expenses" icon="↗"/><StatCard label="Customers" value={dashboardData?.customers??records.customers.length} change="Active CRM records" icon="♙"/></div><section className="surface report-notes"><h3>Available reporting areas</h3><div className="report-grid">{["Daily & monthly revenue","Payment method breakdown","New vs returning customers","Top services by revenue","Staff performance","Customer retention","Low stock & expiry","Campaign delivery results"].map(x=><div key={x}>✦ <span>{x}</span></div>)}</div></section></div>;
  if(activePage==="settings")return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">WORKSPACE CONFIGURATION</div><h1>Settings</h1><p>Manage workspace identity, account access and operating defaults.</p></div></div><section className="surface settings-card"><h3>Business workspace</h3><p className="muted">The active organization is the tenant boundary for salon records.</p><div className="settings-row"><span>Business name</span><b>{user?.organization?.name||"Preview salon"}</b></div><div className="settings-row"><span>Account</span><b>{user?.user?.email||"Preview account"}</b></div><div className="settings-row"><span>Role</span><b>{titleCase(user?.role||"owner")}</b></div><div className="settings-row"><span>Currency</span><b>INR · ₹</b></div><div className="settings-row"><span>Timezone</span><b>Asia/Kolkata</b></div><button className="secondary-button settings-logout" onClick={logout}>Sign out / Exit preview</button></section><section className="surface settings-card"><h3>Integration readiness</h3><div className="settings-row"><span>Neon PostgreSQL</span><b className={dbReady?"status-ok":"status-pending"}>{dbReady?"Connected":"Deferred"}</b></div><div className="settings-row"><span>WhatsApp Business</span><b className="status-pending">Provider setup pending</b></div><div className="settings-row"><span>Payment gateway</span><b className="status-pending">Provider setup pending</b></div></section></div>;
  return null;
 };

 return <div className="app-shell">
  <aside className="sidebar"><div className="brand"><div className="brand-mark">S</div><div><strong>Salon CRM</strong><span>BUSINESS SUITE</span></div></div>
   <div className="workspace-switch"><span className="workspace-avatar">{initials(user?.organization?.name||"Salon")}</span><div><small>WORKSPACE</small><b>{user?.organization?.name||"Sample Salon"}</b></div><span className="switch-chevron">⌄</span></div>
   <nav className="navigation">{NAV.map((item,i)=><div key={item.id}>{item.group&&<div className="nav-group-label">{item.group}</div>}<button className={`nav-item ${activePage===item.id?"active":""}`} onClick={()=>{setActivePage(item.id);setSelectedRow(null)}}><span className="nav-icon">{item.icon}</span><span>{item.label}</span>{item.id==="appointments"&&<small>{records.appointments.length}</small>}</button></div>)}</nav>
   <div className="sidebar-bottom"><div className="plan-card"><span className="plan-spark">✦</span><b>Grow your salon</b><p>Build lasting relationships with every visit.</p><button onClick={()=>setActivePage("loyalty")}>Explore loyalty →</button></div><div className="user-mini"><div className="avatar">{initials(user?.user?.name||"Owner")}</div><div><strong>{user?.user?.name||"Workspace owner"}</strong><span>{titleCase(user?.role||"owner")}</span></div><button className="user-menu" onClick={logout} title="Sign out">⋯</button></div></div>
  </aside>
  <main className="main-content"><header className="topbar"><div><div className="topbar-breadcrumb">Salon CRM <span>/</span> {activeNav?.label||"Overview"}</div><h1>{activeNav?.label||"Overview"}</h1></div><div className="topbar-actions"><div className={`connection-status ${preview?"preview":"connected"}`}><i/>{preview?"Preview workspace":"Workspace online"}</div><button className="top-icon-button" title="Help" onClick={()=>setNotice("Help centre will be available in a later release.")}>?</button><button className="avatar top-avatar" onClick={()=>setActivePage("settings")}>{initials(user?.user?.name||"Owner")}</button></div></header>
   {notice&&<div className="toast-notice"><span>✓</span>{notice}<button onClick={()=>setNotice("")}>×</button></div>}
   <div className="main-view">{content()}</div><footer className="footer">Salon CRM Platform <span>•</span> {preview?"Preview only — no database writes":"Secure salon workspace"}</footer>
  </main>
  {selectedRow&&<Modal title={selectedRow.fullName||selectedRow.name||selectedRow.invoiceNumber||"Record details"} subtitle="Record overview" onClose={()=>setSelectedRow(null)}><div className="detail-list">{Object.entries(selectedRow).filter(([k])=>k!=="id").map(([k,v])=><div key={k}><span>{titleCase(k)}</span><b>{typeof v==="object"?JSON.stringify(v):String(v??"—")}</b></div>)}</div>{activePage==="customers"&&<CustomerConsentManager customer={selectedRow} preview={preview}/>}</Modal>}
 </div>;
}
