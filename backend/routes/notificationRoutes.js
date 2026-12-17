const router=require('express').Router();
const {protect,authorize}=require('../middleware/authMiddleware');
const Notification=require('../models/Notification');
router.use(protect,authorize('customer','professional'));
router.use((req,res,next)=>{res.set('Cache-Control','no-store');next();});
const wrap=fn=>async(req,res)=>{try{await fn(req,res);}catch(e){console.error('Notification error:',e.message);res.status(500).json({success:false,message:'Unable to load notifications'});}};
router.get('/',wrap(async(req,res)=>{
 const recipient=req.user._id;
 const filter=req.query.filter; const query={recipient,...(filter==='read'?{readAt:{$ne:null}}:filter==='unread'?{readAt:null}:{})};
 const page=Math.max(1,Math.min(100000,parseInt(req.query.page)||1));
 const [items,unread,total,filtered]= await Promise.all([Notification.find(query).sort({createdAt:-1,_id:-1}).skip((page-1)*50).limit(50).lean(),Notification.countDocuments({recipient,readAt:null}),Notification.countDocuments({recipient}),Notification.countDocuments(query)]);
 res.json({success:true,items,unread,total,filtered,page});
}));
router.patch('/read-all',wrap(async(req,res)=>{await Notification.updateMany({recipient:req.user._id,readAt:null},{$set:{readAt:new Date()}});req.app.get('io')?.to('user:'+req.user._id).emit('notification:changed');res.json({success:true});}));
router.patch('/:id/read',wrap(async(req,res)=>{if(!/^[a-f0-9]{24}$/i.test(req.params.id))return res.status(400).json({success:false,message:'Invalid notification'});const item=await Notification.findOneAndUpdate({_id:req.params.id,recipient:req.user._id},{$set:{readAt:new Date()}});if(!item)return res.status(404).json({success:false,message:'Notification not found'});req.app.get('io')?.to('user:'+req.user._id).emit('notification:changed');res.json({success:true});}));
module.exports=router;
