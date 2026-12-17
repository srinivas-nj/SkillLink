const mongoose = require('mongoose');
const schema = new mongoose.Schema({
 booking: {type: mongoose.Schema.Types.ObjectId, ref:'Booking', required:true, unique:true},
 customer: {type: mongoose.Schema.Types.ObjectId, ref:'User', required:true},
 professional: {type: mongoose.Schema.Types.ObjectId, ref:'User', required:true},
 rating: {type:Number, required:true, min:1,max:5,validate:Number.isInteger},
 comment: {type:String,trim:true,default:'',maxlength:1000},
 customerName: {type:String,required:true,maxlength:120},
 service: {type:String,default:''}
},{timestamps:true});
schema.index({professional:1,createdAt:-1});
schema.index({customer:1,createdAt:-1});
module.exports=mongoose.model('Review',schema);
