const express=require("express");
const rateLimit=require("express-rate-limit");
const {protect,authorize}=require("../middleware/authMiddleware");
const Application=require("../models/ServiceApplication");
const Booking=require("../models/Booking");
const User=require("../models/User");
const Request=require("../models/ServiceRequest");
const {notifyApplication,notifyNewRequest,notifyCancelledRequest}=require('../services/notificationService');
const router=express.Router();
router.use((req,res,next)=>{res.set("Cache-Control","no-store");next();});
router.use("/jobs",require("./jobRoutes"));
router.use(protect,authorize("customer"));
router.use(rateLimit({windowMs:60000,max:120,standardHeaders:true,legacyHeaders:false,keyGenerator:req=>String(req.user._id)}));
const format=r=>({id:String(r._id),title:r.title,category:r.category,description:r.description,location:r.location,date:r.date,budget:r.budget,status:r.status,selectedApplication:r.selectedApplication?String(r.selectedApplication):null,createdAt:r.createdAt});
const fail=(res,e)=>{if(e.name==="ValidationError"||e.name==="CastError")return res.status(400).json({success:false,message:"Invalid request details"});console.error("Service request error",e);return res.status(500).json({success:false,message:"Unable to process service request"});};
router.get("/",async(req,res)=>{try{const rows=await Request.find({customer:req.user._id}).sort({createdAt:-1});res.json({success:true,requests:await Promise.all(rows.map(async r=>({...format(r),applicationCount:await Application.countDocuments({request:r._id,status:{$ne:"Withdrawn"}})})))});}catch(e){fail(res,e);}});
router.post("/",async(req,res)=>{try{
 const {title,category,description,location,date="",budget=null}=req.body||{};
 const validText=(v,max)=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=max;
 if(!validText(title,120)||!validText(category,50)||!validText(description,2000)||!validText(location,200)||typeof date!=="string"|| (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))|| (budget!==null&&(!Number.isSafeInteger(budget)||budget<0||budget>10000000)))return res.status(400).json({success:false,message:"Check request details and budget"});
 const row=await Request.create({customer:req.user._id,title,category,description,location,date,budget});res.status(201).json({success:true,request:format(row)}); await notifyNewRequest(req,row);
}catch(e){fail(res,e);}});
router.patch("/:id/cancel",async(req,res)=>{try{if(!/^[a-f0-9]{24}$/i.test(req.params.id))return res.status(400).json({success:false,message:"Invalid request ID"});const row=await Request.findOneAndUpdate({_id:req.params.id,customer:req.user._id,status:"Open"},{$set:{status:"Cancelled"}},{returnDocument:"after",runValidators:true});if(!row)return res.status(404).json({success:false,message:"Open request not found"});await notifyCancelledRequest(req,row);res.json({success:true,request:format(row)});}catch(e){fail(res,e);}});
const validId=v=>/^[a-f0-9]{24}$/i.test(v);
const appFormat=(a,r)=>({id:String(a._id),price:a.price,message:a.message,availability:a.availability,status:a.status==="Submitted"&&r.status==="Selected"?"Not selected":a.status,professional:a.professional?{id:String(a.professional._id),name:a.professional.name,profilePhoto:a.professional.profilePhoto,profession:a.professional.profession,experienceBand:a.professional.experienceBand,rating:a.professional.rating,totalReviews:a.professional.totalReviews}:null});
router.get('/:id/applications',async(req,res)=>{try{if(!validId(req.params.id))return res.status(400).json({success:false,message:'Invalid request ID'});const r=await Request.findOne({_id:req.params.id,customer:req.user._id});if(!r)return res.status(404).json({success:false,message:'Request not found'});const rows=await Application.find({request:r._id}).populate('professional','name profilePhoto profession experienceBand rating totalReviews').sort({createdAt:-1});res.json({success:true,applications:rows.map(a=>appFormat(a,r)),request:format(r)});}catch(e){fail(res,e);}});
// Deterministic booking ID makes retries safe on standalone MongoDB.
router.patch('/:id/applications/:applicationId',async(req,res)=>{try{
 const {id,applicationId}=req.params;const {decision}=req.body||{};
 if(!validId(id)||!validId(applicationId)||!['accept','reject'].includes(decision))return res.status(400).json({success:false,message:'Invalid decision'});
 let r=await Request.findOne({_id:id,customer:req.user._id});
 if(!r)return res.status(404).json({success:false,message:'Request not found'});
 let a=await Application.findOne({_id:applicationId,request:r._id});
 if(!a)return res.status(404).json({success:false,message:'Application not found'});
 const conflict=message=>res.status(409).json({success:false,message});
 if(decision==='reject'){
  if(r.status!=='Open')return conflict('Request is not open');
  const result=await Application.updateOne({_id:a._id,status:'Submitted'},{$set:{status:'Rejected'}});
  if(!result.modifiedCount)return conflict('Application is no longer submitted');
  await notifyApplication(req,a,r,'rejected',a.professional,'Application rejected',`${req.user.name} declined your application for ${r.title}.`);
  return res.json({success:true});
 }
 const professional=await User.findOne({_id:a.professional,role:'professional',suspended:{$ne:true}});
 if(!professional)return conflict('Professional unavailable');
 if(!r.date)return conflict('A service date is required. Create a dated request.');
 if(r.status==='Open'){
  if(a.status!=='Submitted')return conflict('Application is no longer submitted');
  a=await Application.findOneAndUpdate({_id:a._id,status:'Submitted'},{$set:{status:'Accepted'}},{returnDocument:'after'});
  if(!a)return conflict('Application changed');
  const selected=await Request.findOneAndUpdate({_id:r._id,customer:req.user._id,status:'Open'},{$set:{status:'Selected',selectedApplication:a._id}},{returnDocument:'after'});
  if(!selected){await Application.updateOne({_id:a._id,status:'Accepted'},{$set:{status:'Submitted'}});return conflict('Request changed');}
  r=selected;
 }
 if(r.status!=='Selected'||String(r.selectedApplication)!==applicationId||a.status!=='Accepted')return conflict('This application is not selected');
 const now=new Date();
 const data={_id:r._id,serviceRequest:r._id,serviceApplication:a._id,customer:r.customer,professional:a.professional,customerName:req.user.name,professionalName:professional.name,service:r.category,location:r.location,date:r.date,note:r.description,quotedPrice:a.price,price:a.price,quotationNote:a.message,currency:'INR',quotedAt:a.createdAt,quotationRespondedAt:now,acceptedAt:now,status:'Accepted'};
 let booking=await Booking.findById(r._id);
 if(!booking){try{booking=await Booking.create(data);}catch(e){if(e.code!==11000)throw e;booking=await Booking.findById(r._id);}}
 if(!booking||String(booking.serviceApplication)!==applicationId||String(booking.customer)!==String(req.user._id))return conflict('Booking link conflict');
 await notifyApplication(req,a,r,'accepted',a.professional,'Application accepted',`${req.user.name} selected you for ${r.title}. Your booking is confirmed.`);
 return res.json({success:true,bookingId:String(booking._id)});
}catch(e){fail(res,e);}});
module.exports=router;
