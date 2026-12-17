const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const {rateLimit} = require('express-rate-limit');
const Admin = require('../models/Admin');
const router = express.Router();
const cookie = 'skilllink_admin';
const ttl = 8*60*60*1000;
const options = {httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/api/admin'};
const hash = token => crypto.createHash('sha256').update(token).digest('hex');
router.use((req,res,next)=>{res.set('Cache-Control','no-store'); if(!['GET','HEAD','OPTIONS'].includes(req.method) && (req.get('origin') !== (process.env.CLIENT_URL || 'http://localhost:5173') || !req.is('application/json'))) return res.status(403).json({message:'Request rejected'}); next();});
const limiter=rateLimit({windowMs:15*60*1000,limit:8,standardHeaders:true,legacyHeaders:false,message:{message:'Too many login attempts. Try again later.'}});
async function requireAdmin(req,res,next){const token=req.cookies[cookie];if(typeof token!=='string'||! /^[a-f0-9]{64}$/.test(token))return res.status(401).json({message:'Admin login required'});const admin=await Admin.findOne({sessionHash:hash(token),sessionExpires:{$gt:new Date()},active:true}).select('email');if(!admin)return res.status(401).json({message:'Admin login required'});req.admin=admin;next();}
router.post('/login',limiter,async(req,res)=>{const {email,password}=req.body||{};if(typeof email!=='string'||email.length>254||typeof password!=='string'||Buffer.byteLength(password)>72||!password)return res.status(400).json({message:'Invalid credentials'});const admin=await Admin.findOne({email:email.trim().toLowerCase(),active:true}).select('+password');const valid=await bcrypt.compare(password,admin?.password || '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxZQp1f1QvGQ9r5J4q8fZfG1L2e');if(!admin||!valid)return res.status(401).json({message:'Invalid credentials'});const token=crypto.randomBytes(32).toString('hex');await Admin.updateOne({_id:admin._id,active:true},{$set:{sessionHash:hash(token),sessionExpires:new Date(Date.now()+ttl)}});res.cookie(cookie,token,{...options,maxAge:ttl});res.json({success:true,admin:{email:admin.email}});});
router.get('/me',requireAdmin,(req,res)=>res.json({success:true,admin:{email:req.admin.email}}));
router.post('/logout',requireAdmin,async(req,res)=>{await Admin.updateOne({_id:req.admin._id,sessionHash:hash(req.cookies[cookie])},{$unset:{sessionHash:1,sessionExpires:1}});res.clearCookie(cookie,options);res.json({success:true});});
const {getOverview}=require('../services/adminOverviewService');
const overviewLimiter=rateLimit({windowMs:60*1000,limit:30,standardHeaders:true,legacyHeaders:false,message:{message:'Too many overview requests. Please retry shortly.'}});
router.get('/overview',requireAdmin,overviewLimiter,async(req,res)=>{
  try { res.json({success:true,overview:await getOverview()}); }
  catch(error){ console.error('[Admin overview]',error.name); res.status(503).json({message:'Platform statistics are temporarily unavailable.'}); }
});
const usersService=require('../services/adminUsersService');
const usersLimiter=rateLimit({windowMs:60000,limit:60,standardHeaders:true,legacyHeaders:false});
const handle=fn=>async(req,res)=>{try{res.json({success:true,...await fn(req)});}catch(e){if(e.status===400||e.status===404)return res.status(e.status).json({message:e.message});console.error('[Admin users]',e.name);res.status(503).json({message:'Account management temporarily unavailable.'});}};
router.get('/users',requireAdmin,usersLimiter,handle(req=>usersService.list(req.query)));
router.get('/users/:id',requireAdmin,usersLimiter,handle(req=>usersService.detail(req.params.id)));
router.post('/users/:id/verification',requireAdmin,usersLimiter,handle(async req=>({user:await usersService.verify(req.params.id,req.body,req.admin)})));
router.post('/users/:id/status',requireAdmin,usersLimiter,handle(async req=>{const user=await usersService.suspend(req.params.id,req.body,req.admin);req.app.get('io')?.in('user:'+String(user._id)).disconnectSockets(true);return {user};}));
const work=require('../services/adminWorkService');
for(const kind of ['requests','bookings']){
 router.get('/'+kind,requireAdmin,usersLimiter,handle(req=>work.list(kind,req.query)));
 router.get('/'+kind+'/:id',requireAdmin,usersLimiter,handle(req=>work.detail(kind,req.params.id)));
}
const monitoring=require('../services/adminMonitoringService');
for(const kind of ['payments','reviews','tickets'])router.get('/'+kind,requireAdmin,usersLimiter,handle(req=>monitoring.list(kind,req.query)));
router.post('/tickets/:id/status',requireAdmin,usersLimiter,handle(req=>monitoring.updateTicket(req.params.id,req.body)));
router.get('/ai-monitoring',requireAdmin,overviewLimiter,handle(()=>monitoring.ai()));
router.get('/settings',requireAdmin,overviewLimiter,async(req,res)=>{
 const admin=await Admin.findById(req.admin._id).select('email createdAt updatedAt +sessionExpires');
 res.json({success:true,settings:{email:admin.email,createdAt:admin.createdAt,sessionExpires:admin.sessionExpires,environment:process.env.NODE_ENV==='production'?'Production':'Development',database:Admin.db.readyState===1?'Connected':'Unavailable',sessionHours:8}});
});
router.post('/settings/password',requireAdmin,limiter,async(req,res)=>{
 const {currentPassword,newPassword}=req.body||{};
 if(typeof currentPassword!=='string'||typeof newPassword!=='string'||Buffer.byteLength(currentPassword)>72||Buffer.byteLength(newPassword)>72||newPassword.length<12||currentPassword===newPassword)return res.status(400).json({message:'Choose a different password of at least 12 characters and at most 72 UTF-8 bytes.'});
 const sessionHash=hash(req.cookies[cookie]);
 const admin=await Admin.findOne({_id:req.admin._id,sessionHash,active:true,sessionExpires:{$gt:new Date()}}).select('+password');
 if(!admin)return res.status(401).json({message:'Admin login required'});
 if(!await bcrypt.compare(currentPassword,admin.password))return res.status(400).json({message:'Current password is incorrect.'});
 const password=await bcrypt.hash(newPassword,12);
 const result=await Admin.updateOne({_id:admin._id,sessionHash,password:admin.password,active:true,sessionExpires:{$gt:new Date()}},{$set:{password},$unset:{sessionHash:1,sessionExpires:1}});
 if(!result.modifiedCount)return res.status(401).json({message:'Session changed. Sign in again.'});
 res.clearCookie(cookie,options);res.json({success:true});
});
module.exports=router;
