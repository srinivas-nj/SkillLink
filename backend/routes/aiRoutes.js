const express=require('express');
const {rateLimit}=require('express-rate-limit');
const {protect,authorize}=require('../middleware/authMiddleware');
const ollama=require('../services/ollamaService');
const {recommend}=require('../services/recommendationService');
const {matchJobs}=require('../services/jobMatchingService');
const AIConversation=require('../models/AIConversation');
const router=express.Router();
router.use((req,res,next)=>{res.set('Cache-Control','no-store');next();});
// Cookie-authenticated writes must come from the configured frontend origin.
// Non-browser clients may omit Origin, but browser requests cannot spoof it.
const clientOrigin=new URL(process.env.CLIENT_URL||'http://localhost:5173').origin;
router.use((req,res,next)=>{
  if(!['GET','HEAD','OPTIONS'].includes(req.method)){
    const origin=req.get('Origin');
    if((origin&&origin!==clientOrigin)||(!origin&&req.get('Sec-Fetch-Site')==='cross-site'))return res.status(403).json({success:false,message:'AI request origin is not allowed.'});
    if(['POST','PATCH'].includes(req.method)&&!req.is('application/json'))return res.status(415).json({success:false,message:'AI requests must use JSON.'});
  }
  next();
});
router.use(protect,authorize('customer','professional'));

const limiter=limit=>rateLimit({windowMs:60000,limit,keyGenerator:req=>String(req.user._id),standardHeaders:'draft-8',legacyHeaders:false,message:{success:false,message:'Too many AI requests. Try again shortly.'}});
const readLimit=limiter(90),writeLimit=limiter(30),chatLimit=limiter(12);
const scope=req=>({owner:req.user._id,role:req.user.role});
const validId=id=>typeof id==='string'&&/^[a-f0-9]{24}$/i.test(id);
const summary=c=>({id:String(c._id),title:c.title,updatedAt:c.updatedAt,createdAt:c.createdAt});
const detail=c=>({...summary(c),messages:c.messages});
const notFound=res=>res.status(404).json({success:false,message:'Conversation not found.'});
const badId=res=>res.status(400).json({success:false,message:'Invalid conversation ID.'});
// Do not log request text, generated replies, credentials or database error payloads.
const safeError=(label,error)=>console.error(label, ['TimeoutError','AbortError','ValidationError','MongoServerError','TypeError','SyntaxError'].includes(error?.name)?error.name:'Error');
const dbError=(res,error)=>{safeError('[SkillLink AI history]',error);return res.status(500).json({success:false,message:'Could not access AI history. Please try again.'});};
router.get('/health',readLimit,async(req,res)=>{
  try{const status=await ollama.health();res.status(status.chatReady?200:503).json({success:status.chatReady,...status});}
  catch{res.status(503).json({success:false,message:'Ollama is unavailable. Start Ollama and try again.'});}
});
router.get('/conversations',readLimit,async(req,res)=>{
  const page=Number(req.query.page??0);
  if(!Number.isSafeInteger(page)||page<0||page>10000)return res.status(400).json({success:false,message:'Invalid page.'});
  try{
    const rows=await AIConversation.find(scope(req)).select('title updatedAt createdAt').sort({updatedAt:-1,_id:-1}).skip(page*30).limit(31).lean();
    res.json({success:true,conversations:rows.slice(0,30).map(summary),hasMore:rows.length>30});
  }catch(e){dbError(res,e);}
});
router.get('/conversations/:id',readLimit,async(req,res)=>{
  if(!validId(req.params.id))return badId(res);
  try{const c=await AIConversation.findOne({...scope(req),_id:req.params.id}).lean();if(!c)return notFound(res);res.json({success:true,conversation:detail(c)});}catch(e){dbError(res,e);}
});
router.patch('/conversations/:id',writeLimit,async(req,res)=>{
  if(!validId(req.params.id))return badId(res);
  const title=typeof req.body?.title==='string'?req.body.title.trim():'';
  if(!title||title.length>100)return res.status(400).json({success:false,message:'Enter a title of 1 to 100 characters.'});
  try{const c=await AIConversation.findOneAndUpdate({...scope(req),_id:req.params.id},{$set:{title}},{returnDocument:'after',runValidators:true}).select('title createdAt updatedAt').lean();if(!c)return notFound(res);res.json({success:true,conversation:summary(c)});}catch(e){dbError(res,e);}
});
router.delete('/conversations/:id',writeLimit,async(req,res)=>{
  if(!validId(req.params.id))return badId(res);
  try{const result=await AIConversation.deleteOne({...scope(req),_id:req.params.id});if(!result.deletedCount)return notFound(res);res.json({success:true});}catch(e){dbError(res,e);}
});
let busy=false;
router.post('/chat',chatLimit,async(req,res)=>{
  const raw=req.body?.message,mode=req.body?.mode??'chat',id=req.body?.conversationId??null;
  if(typeof raw!=='string'||!raw.trim()||raw.length>1500)return res.status(400).json({success:false,message:'Enter a message of 1 to 1500 characters.'});
  if(!['chat','jobs','draft'].includes(mode))return res.status(400).json({success:false,message:'Invalid AI mode.'});
  if(id!==null&&!validId(id))return badId(res);
  if((mode==='jobs'&&req.user.role!=='professional')||(mode==='draft'&&req.user.role!=='customer'))return res.status(403).json({success:false,message:'This AI action is not available for your role.'});
  if(busy){res.set('Retry-After','5');return res.status(429).json({success:false,message:'AI is busy. Please try again shortly.'});}
  busy=true;
  const message=raw.trim();
  try{
    let previous=null;
    try{if(id){previous=await AIConversation.findOne({...scope(req),_id:id}).lean();if(!previous)return notFound(res);}}catch(e){return dbError(res,e);}
    let result;
    if(mode==='jobs'){
      const jobs=await matchJobs(req.user);
      result={reply:jobs.length?'Here are matching open jobs you have not applied for. Scores are approximate relevance indicators.':'No matching unapplied open jobs found. Check Find jobs for all available requests.',jobs};
    }else if(mode==='draft'){
      const draft=await ollama.draftRequest(message);
      result={reply:'Review and edit this AI-generated draft before publishing. Enter your preferred date and budget yourself.',draft};
    }else{
      const matches=req.user.role==='customer'?await recommend(message,req.user):null;
      if(matches!==null)result={reply:matches.length?'Here are matching registered professionals. Check their availability and profile before booking.':'No matching available professional was found in the current search. Try Explore services or post a service request.',recommendations:matches};
      else result={reply:await ollama.chat(message,req.user.role,previous?.messages||[])};
    }
    const assistant={role:'assistant',mode,content:result.reply.slice(0,12000)};
    for(const key of ['jobs','recommendations','draft'])if(result[key]!==undefined)assistant[key]=result[key];
    const pair=[{role:'user',mode,content:message},assistant];
    let saved;
    try{
      if(previous){
        // Append as one atomic write. Never recreate a conversation deleted during inference.
        saved=await AIConversation.findOneAndUpdate({...scope(req),_id:id},{$push:{messages:{$each:pair,$slice:-60}}},{returnDocument:'after',runValidators:true});
        if(!saved)return notFound(res);
      }else{
        const title=(mode==='jobs'?'Matching jobs':message.replace(/\s+/g,' ').slice(0,80));
        saved=await AIConversation.create({...scope(req),title,messages:pair});
      }
    }catch(e){return dbError(res,e);}
    res.json({success:true,...result,reply:assistant.content,model:ollama.model,conversation:detail(saved)});
  }catch(error){safeError('[SkillLink AI]',error);const timeout=error?.name==='TimeoutError'||error?.name==='AbortError';res.status(timeout?504:503).json({success:false,message:timeout?'AI response timed out. Try a shorter question.':'AI response or matching failed. Check the backend terminal and try again.'});}
  finally{busy=false;}
});
module.exports=router;
