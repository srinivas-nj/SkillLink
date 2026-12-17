const mongoose=require('mongoose');
const schema=new mongoose.Schema({request:{type:mongoose.Schema.Types.ObjectId,ref:'ServiceRequest',required:true,immutable:true},professional:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,immutable:true},price:{type:Number,required:true,min:1,max:10000000,validate:Number.isSafeInteger},message:{type:String,required:true,trim:true,maxlength:2000},availability:{type:String,required:true,trim:true,maxlength:200},status:{type:String,enum:['Submitted','Withdrawn','Accepted','Rejected'],default:'Submitted'}},{timestamps:true});
schema.index({request:1,professional:1},{unique:true});
schema.index({professional:1,createdAt:-1});
module.exports=mongoose.model('ServiceApplication',schema);
