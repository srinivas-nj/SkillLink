const mongoose = require('mongoose');
const schema = new mongoose.Schema({email:{type:String,required:true,unique:true,lowercase:true,trim:true},password:{type:String,required:true,select:false},active:{type:Boolean,default:true},sessionHash:{type:String,select:false},sessionExpires:{type:Date,select:false}}, {timestamps:true});
module.exports = mongoose.model('Admin',schema);
