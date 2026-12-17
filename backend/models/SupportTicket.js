const mongoose = require('mongoose');
const schema = new mongoose.Schema({
 owner: {type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,immutable:true},
 category:{type:String,enum:['Account','Jobs & applications','Bookings','Payments','AI assistant','Technical issue','Other'],required:true},
 subject:{type:String,trim:true,required:true,maxlength:120},
 description:{type:String,trim:true,required:true,maxlength:2000},
 status:{type:String,enum:['Open','In progress','Resolved','Closed'],default:'Open'}
},{timestamps:true});
schema.index({owner:1,createdAt:-1});
module.exports=mongoose.model('SupportTicket',schema);
