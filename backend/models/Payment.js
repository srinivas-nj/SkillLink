const mongoose = require('mongoose');
const schema = new mongoose.Schema({
 booking:{type:mongoose.Schema.Types.ObjectId,ref:'Booking',required:true,unique:true},
 customer:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},
 professional:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},
 amount:{type:Number,required:true,min:100,validate:Number.isSafeInteger},
 currency:{type:String,enum:['INR'],default:'INR'},
 mode:{type:String,enum:['test'],default:'test'},
 orderId:{type:String,required:true,unique:true},
 paymentId:{type:String,unique:true,sparse:true},
 status:{type:String,enum:['Pending','Paid'],default:'Pending'},
 paidAt:Date
},{timestamps:true});
module.exports=mongoose.model('Payment',schema);
