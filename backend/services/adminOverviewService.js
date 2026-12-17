const User = require('../models/User');
const Booking = require('../models/Booking');
const Request = require('../models/ServiceRequest');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const Application = require('../models/ServiceApplication');
const opts = { maxTimeMS: 8000 };
const count = (model, filter = {}) => model.countDocuments(filter).setOptions(opts);
const grouped = (model, field) => model.aggregate([{ $group: { _id: '$' + field, count: { $sum: 1 } } }]).option(opts);
const recent = (model, fields) => model.find({}).select(fields).sort({ createdAt: -1, _id: -1 }).limit(6).lean().setOptions(opts);
const byStatus = rows => Object.fromEntries(rows.filter(r => typeof r._id === 'string').map(r => [r._id,r.count]));
async function getOverview(now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  const series = model => model.aggregate([{ $match: { createdAt: { $gte: start, $lt: end } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' } }, count: { $sum: 1 } } }]).option(opts);
  const [customers, professionals, verified, bookings, requests, applications, reviews, payments, users, recentBookings, recentPayments, registrations, bookingDays] = await Promise.all([
    count(User,{role:'customer'}), count(User,{role:'professional'}), count(User,{role:{$in:['customer','professional']},isVerified:true}),
    grouped(Booking,'status'), grouped(Request,'status'), count(Application), count(Review),
    Payment.aggregate([{ $match:{status:'Paid',currency:'INR'} },{ $group:{_id:'$mode',count:{$sum:1},amountPaise:{$sum:'$amount'}} }]).option(opts),
    recent(User,'name role profession createdAt'), recent(Booking,'service status customerName professionalName price createdAt'),
    recent(Payment,'amount currency mode status createdAt paidAt'), series(User), series(Booking)
  ]);
  const b=byStatus(bookings), r=byStatus(requests), reg=byStatus(registrations), bd=byStatus(bookingDays);
  const modes={test:{count:0,amountPaise:0},live:{count:0,amountPaise:0},unknown:{count:0,amountPaise:0}};
  for(const p of payments){const mode=p._id==='test'||p._id==='live'?p._id:'unknown';modes[mode].count+=p.count;modes[mode].amountPaise+=p.amountPaise;}
  const activity=Array.from({length:7},(_,i)=>{const date=new Date(start.getTime()+i*86400000).toISOString().slice(0,10);return {date,registrations:reg[date]||0,bookings:bd[date]||0};});
  return {asOf:now.toISOString(),counts:{customers,professionals,verified,bookings:bookings.reduce((a,x)=>a+x.count,0),requests:requests.reduce((a,x)=>a+x.count,0),openRequests:r.Open||0,applications,reviews},bookingStatuses:b,requestStatuses:r,payments:modes,activity,recent:{users,bookings:recentBookings,payments:recentPayments}};
}
module.exports={getOverview};
