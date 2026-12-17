const express=require('express');
const crypto=require('node:crypto');
const mongoose=require('mongoose');
const {rateLimit}=require('express-rate-limit');
const {protect,authorize}=require('../middleware/authMiddleware');
const Booking=require('../models/Booking');
const Payment=require('../models/Payment');
const {notifyBooking}=require('../services/notificationService');
async function notifyPaid(req,payment){
 const amount=(payment.amount/100).toLocaleString('en-IN',{style:'currency',currency:'INR'});
 const booking={_id:payment.booking};
 await Promise.all([
  notifyBooking(req,booking,'payment-paid',payment.professional,'Test payment received',`${req.user.name} paid ${amount} for your completed service (Test Mode).`),
  notifyBooking(req,booking,'payment-paid',payment.customer,'Test payment successful',`Your ${amount} test payment has been verified. No real money was transferred.`)
 ]);
}
const router=express.Router();
router.use(protect,authorize('customer','professional'),rateLimit({windowMs:60000,limit:60,keyGenerator:req=>String(req.user._id)}));
router.use((req,res,next)=>{res.set('Cache-Control','no-store');next();});
const fail=(res,status,message)=>res.status(status).json({success:false,message});
const config=()=>{const key=process.env.RAZORPAY_KEY_ID,secret=process.env.RAZORPAY_KEY_SECRET;if(!key?.startsWith('rzp_test_')||!secret)throw new Error('Test credentials unavailable');return {key,secret};};
async function gateway(path,body){const {key,secret}=config();const response=await fetch('https://api.razorpay.com/v1/'+path,{method:body?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(key+':'+secret).toString('base64'),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});if(!response.ok)throw new Error('Gateway request failed');return response.json();}
const valid=id=>typeof id==='string'&&/^[a-f0-9]{24}$/i.test(id);
const wrap=fn=>async(req,res)=>{try{await Payment.init();await fn(req,res);}catch(e){console.error('Payment operation failed:',e.name);if(!res.headersSent)fail(res,503,'Payment service unavailable. Retry shortly.');}};
router.get('/',wrap(async(req,res)=>{const filter={[req.user.role]:req.user._id};const payments=await Payment.find(filter).sort({createdAt:-1}).limit(200).lean();res.json({success:true,payments});}));
router.post('/orders',authorize('customer'),wrap(async(req,res)=>{
 const id=req.body.bookingId;if(!valid(id))return fail(res,400,'Invalid booking ID');
 const booking=await Booking.findOne({_id:id,customer:req.user._id,status:'Completed'}).lean();
 if(!booking)return fail(res,404,'Completed booking not found');
 if(!Number.isSafeInteger(booking.price)||booking.price<1||booking.price>10000000)return fail(res,409,'Invalid approved price');
 const {key}=config();let payment=await Payment.findOne({booking:id});
 if(!payment){const order=await gateway('orders',{amount:booking.price*100,currency:'INR',receipt:'sl_'+id});if(order.amount!==booking.price*100||order.currency!=='INR'||!/^order_\w+$/.test(order.id))throw new Error('Unexpected order');try{payment=await Payment.create({booking:id,customer:booking.customer,professional:booking.professional,amount:order.amount,orderId:order.id});}catch(e){if(e.code!==11000)throw e;payment=await Payment.findOne({booking:id});if(!payment)throw e;}}
 if(payment.status==='Paid')return fail(res,409,'Booking already paid');
 res.json({success:true,keyId:key,orderId:payment.orderId,amount:payment.amount,currency:payment.currency,mode:'test'});
}));
router.post('/verify',authorize('customer'),wrap(async(req,res)=>{
 const {razorpay_order_id:order,razorpay_payment_id:pid,razorpay_signature:sig}=req.body;
 if(typeof order!=='string'||!/^order_\w{1,80}$/.test(order)||typeof pid!=='string'||!/^pay_\w{1,80}$/.test(pid)||typeof sig!=='string'||! /^[a-f0-9]{64}$/i.test(sig))return fail(res,400,'Invalid payment details');
 const payment=await Payment.findOne({orderId:order,customer:req.user._id});if(!payment)return fail(res,404,'Order not found');
 const expected=crypto.createHmac('sha256',config().secret).update(payment.orderId+'|'+pid).digest();if(!crypto.timingSafeEqual(expected,Buffer.from(sig,'hex')))return fail(res,400,'Invalid signature');
 if(payment.status==='Paid'){if(payment.paymentId!==pid)return fail(res,409,'Already paid');await notifyPaid(req,payment);return res.json({success:true,payment});}
 const remote=await gateway('payments/'+pid);if(remote.order_id!==payment.orderId||remote.amount!==payment.amount||remote.currency!==payment.currency||remote.status!=='captured')return fail(res,409,'Payment not captured or details mismatch');
 const updated=await Payment.findOneAndUpdate({_id:payment._id,status:'Pending'},{$set:{status:'Paid',paymentId:pid,paidAt:new Date()}},{new:true});
 const result=updated||await Payment.findById(payment._id);if(result.paymentId!==pid)return fail(res,409,'Already paid');await notifyPaid(req,result);res.json({success:true,payment:result});
}));
module.exports=router;
