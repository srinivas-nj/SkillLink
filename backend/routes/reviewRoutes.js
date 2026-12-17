const express=require('express');
const mongoose=require('mongoose');
const Review=require('../models/Review');
const Booking=require('../models/Booking');
const User=require('../models/User');
const {protect,authorize}=require('../middleware/authMiddleware');
const {notifyBooking}=require('../services/notificationService');
const router=express.Router();
router.use(protect,(req,res,next)=>{res.set('Cache-Control','no-store');next();});
const valid=id=>typeof id==='string' && /^[a-f0-9]{24}$/i.test(id);
const wrap=fn=>async(req,res,next)=>{try{await fn(req,res);}catch(e){if(e.code===11000)return res.status(409).json({success:false,message:'Booking already reviewed'});next(e);}};
const format=r=>({id:String(r._id),bookingId:String(r.booking),professionalId:String(r.professional),customerName:r.customerName,service:r.service,rating:r.rating,comment:r.comment,createdAt:r.createdAt});
router.post('/',authorize('customer'),wrap(async(req,res)=>{
 const {bookingId,rating,comment=''}=req.body||{};
 if(!valid(bookingId)||!Number.isInteger(rating)||rating<1||rating>5||typeof comment!=='string'||comment.trim().length>1000)return res.status(400).json({success:false,message:'Invalid booking, rating or comment'});
 const b=await Booking.findOne({_id:bookingId,customer:req.user._id,status:'Completed'}).lean();
 if(!b||String(b.professional)===String(req.user._id))return res.status(404).json({success:false,message:'Eligible completed booking not found'});
 await Review.init();
 const r=await Review.create({booking:b._id,customer:req.user._id,professional:b.professional,rating,comment:comment.trim(),customerName:req.user.name,service:b.service});
 await notifyBooking(req,b,'review-submitted',b.professional,'New customer review',`${req.user.name} rated your ${b.service || 'service'} ${rating}/5 stars.`);
 res.status(201).json({success:true,review:format(r)});
}));
router.get('/mine',wrap(async(req,res)=>{
 const filter=req.user.role==='customer'?{customer:req.user._id}:{professional:req.user._id};
 const rows=await Review.find(filter).sort({createdAt:-1,_id:-1}).limit(100).lean();
 res.json({success:true,reviews:rows.map(format)});
}));
router.get('/professional/:id',wrap(async(req,res)=>{
 if(!valid(req.params.id))return res.status(400).json({success:false,message:'Invalid professional ID'});
 const id=new mongoose.Types.ObjectId(req.params.id);
 if(!await User.exists({_id:id,role:'professional'}))return res.status(404).json({success:false,message:'Professional not found'});
 const groups=await Review.aggregate([{$match:{professional:id}},{$group:{_id:'$rating',count:{$sum:1}}}]);
 const distribution={1:0,2:0,3:0,4:0,5:0};let totalReviews=0,sum=0;
 for(const g of groups){distribution[g._id]=g.count;totalReviews+=g.count;sum+=g._id*g.count;}
 const rows=await Review.find({professional:id}).sort({createdAt:-1,_id:-1}).limit(100).lean();
 res.json({success:true,rating:totalReviews?Math.round(sum/totalReviews*100)/100:0,totalReviews,distribution,reviews:rows.map(r=>({id:String(r._id),customerName:r.customerName,service:r.service,rating:r.rating,comment:r.comment,createdAt:r.createdAt}))});
}));
module.exports=router;
