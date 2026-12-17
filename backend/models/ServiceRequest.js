const mongoose = require("mongoose");
const categories = ["Electrician","Plumber","Carpenter","Painting","Mechanic","AC Repair","Cleaning","Mason","Gardener","Appliance Repair"];
const schema = new mongoose.Schema({
 customer: {type: mongoose.Schema.Types.ObjectId, ref:"User", required:true, immutable:true},
 title:{type:String,required:true,trim:true,maxlength:120},
 category:{type:String,required:true,enum:categories},
 description:{type:String,required:true,trim:true,maxlength:2000},
 location:{type:String,required:true,trim:true,maxlength:200},
 date:{type:String,default:""},
 budget:{type:Number,default:null,min:0,max:10000000,validate:v=>v===null||Number.isSafeInteger(v)},
 selectedApplication:{type:mongoose.Schema.Types.ObjectId,ref:"ServiceApplication",default:null},
 status:{type:String,enum:["Open","Selected","Cancelled","Completed"],default:"Open"}
},{timestamps:true});
schema.index({customer:1,createdAt:-1});
schema.index({category:1,status:1,createdAt:-1});
module.exports=mongoose.model("ServiceRequest",schema);
