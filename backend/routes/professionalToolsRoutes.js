const router=require('express').Router();
const {rateLimit}=require('express-rate-limit');
const {protect,authorize}=require('../middleware/authMiddleware');
const User=require('../models/User');
const Ticket=require('../models/SupportTicket');
const fail=(res,status,message)=>res.status(status).json({success:false,message});
const categories=['Account','Jobs & applications','Bookings','Payments','AI assistant','Technical issue','Other'];
const settings=u=>({availability:u.availability||'available',jobNotifications:u.professionalPreferences?.jobNotifications!==false,profileRecommendations:u.professionalPreferences?.profileRecommendations!==false});
const ticket=t=>({id:String(t._id),category:t.category,subject:t.subject,description:t.description,status:t.status,createdAt:t.createdAt,updatedAt:t.updatedAt});
const wrap=fn=>async(req,res)=>{try{await fn(req,res);}catch(e){if(e.name==='ValidationError'||e.name==='CastError')return fail(res,400,'Invalid details');console.error('Professional tools:',e.name);return fail(res,500,'Unable to process request. Try again.');}};
router.use(protect,authorize('professional'));
router.use(rateLimit({windowMs:60000,max:60,keyGenerator:req=>String(req.user._id)}));
router.use((req,res,next)=>{res.set('Cache-Control','no-store');if(!['GET','HEAD'].includes(req.method)){const origin=req.get('origin');if(origin&&origin!==(process.env.CLIENT_URL||'http://localhost:5173'))return fail(res,403,'Origin not allowed');if(!req.is('application/json'))return fail(res,415,'JSON required');}next();});
router.get('/settings',(req,res)=>res.json({success:true,settings:settings(req.user)}));
router.patch('/settings',wrap(async(req,res)=>{
 const b=req.body;if(!b||Array.isArray(b)||typeof b!=='object'||!Object.keys(b).length||Object.keys(b).some(k=>!['availability','jobNotifications','profileRecommendations'].includes(k)))return fail(res,400,'Invalid settings');
 const patch={};if('availability' in b){if(!['available','busy','unavailable'].includes(b.availability))return fail(res,400,'Invalid availability');patch.availability=b.availability;}
 for(const k of ['jobNotifications','profileRecommendations'])if(k in b){if(typeof b[k]!=='boolean')return fail(res,400,'Invalid preference');patch['professionalPreferences.'+k]=b[k];}
 const u=await User.findOneAndUpdate({_id:req.user._id,role:'professional'},{$set:patch},{returnDocument:'after',runValidators:true});if(!u)return fail(res,404,'Account not found');res.json({success:true,settings:settings(u)});
}));
router.get('/tickets',wrap(async(req,res)=>{const rows=await Ticket.find({owner:req.user._id}).sort({createdAt:-1}).limit(100).lean();res.json({success:true,tickets:rows.map(ticket)});}));
router.post('/tickets',rateLimit({windowMs:60000,max:3,keyGenerator:req=>String(req.user._id)}),wrap(async(req,res)=>{const {category,subject,description}=req.body||{};if(!categories.includes(category)||typeof subject!=='string'||subject.trim().length<5||subject.trim().length>120||typeof description!=='string'||description.trim().length<10||description.trim().length>2000)return fail(res,400,'Enter a category, subject (5–120 characters) and description (10–2000 characters).');const t=await Ticket.create({owner:req.user._id,category,subject:subject.trim(),description:description.trim()});res.status(201).json({success:true,ticket:ticket(t)});}));
router.patch('/tickets/:id/close',wrap(async(req,res)=>{if(!/^[a-f0-9]{24}$/i.test(req.params.id))return fail(res,400,'Invalid ticket');const t=await Ticket.findOneAndUpdate({_id:req.params.id,owner:req.user._id,status:{$in:['Open','In progress','Resolved']}},{$set:{status:'Closed'}},{returnDocument:'after'});if(!t)return fail(res,404,'Ticket not found or already closed');res.json({success:true,ticket:ticket(t)});}));
module.exports=router;
