const mongoose = require('mongoose');
const schema = new mongoose.Schema({
 recipient:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
 eventKey:{type:String,required:true}, title:{type:String,required:true},
 body:{type:String,required:true}, conversationId:{type:String,default:""}, bookingId:{type:String,default:""},
 requestId:{type:String,default:""}, applicationId:{type:String,default:""},
 readAt:{type:Date,default:null}
},{timestamps:true});
schema.index({recipient:1,eventKey:1},{unique:true});
schema.index({recipient:1,createdAt:-1});
schema.index({recipient:1,readAt:1});
module.exports=mongoose.model('Notification',schema);
