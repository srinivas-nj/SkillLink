const User=require('../models/User');
const Review=require('../models/Review');
const {embedRankInputs}=require('./ollamaService');
const groups={plumber:/\b(plumb\w*|leak\w*|pipe\w*|tap\w*|faucet\w*)\b/i,electrician:/\b(electric\w*|wiring|socket\w*|switch\w*)\b/i,mechanic:/\b(mechanic\w*|bike|car|engine|vehicle)\b/i,'ac technician':/\b(ac|air condition\w*|cooling)\b/i,painter:/\b(paint\w*)\b/i,'cleaning professional':/\b(clean\w*)\b/i,carpenter:/\b(carpent\w*|furniture|woodwork)\b/i};
async function recommend(message,user){
 const categories=Object.entries(groups).filter(([,pattern])=>pattern.test(message)).map(([name])=>name);
 if(!categories.length)return null;
 const people=await User.find({role:'professional',suspended:{$ne:true},profession:{$exists:true,$type:'string',$ne:''},availability:{$ne:'unavailable'}}).select('name profession skills city district location availability').sort({_id:1}).limit(200).lean();
 const candidates=people.filter(p=>typeof p.profession==='string'&&p.profession.trim()&&categories.some(c=>p.profession.toLowerCase().includes(c)||groups[c].test(p.profession)));
 if(!candidates.length)return [];
 const vectors=await embedRankInputs([message,...candidates.map(p=>`${p.profession} ${(Array.isArray(p.skills)?p.skills.filter(x=>typeof x==='string').slice(0,12).join(' '):typeof p.skills==='string'?p.skills:'')}`.slice(0,600))]);
 const stats=await Review.aggregate([{$match:{professional:{$in:candidates.map(p=>p._id)}}},{$group:{_id:'$professional',rating:{$avg:'$rating'},count:{$sum:1}}}]);
 const byId=new Map(stats.map(s=>[String(s._id),s]));
 return candidates.map((p,i)=>{const s=byId.get(String(p._id));const rating=s?Math.round(s.rating*10)/10:null;const similarity=vectors[0].reduce((sum,v,j)=>sum+v*vectors[i+1][j],0);const local=typeof user.city==='string'&&!!user.city.trim()&&user.city.toLowerCase()===String(p.city||'').toLowerCase();return {id:String(p._id),name:p.name,profession:p.profession,location:p.city||p.district||p.location||'',availability:p.availability,rating,reviewCount:s?.count||0,score:similarity+(local?.08:0)+(p.availability==='available'?.08:0)+(rating||0)*.01};}).sort((a,b)=>b.score-a.score).slice(0,3).map(({score,...p})=>p);
}
module.exports={recommend};
