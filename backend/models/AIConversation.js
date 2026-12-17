const mongoose = require('mongoose');
const messageSchema = new mongoose.Schema({
  role: {type:String,enum:['user','assistant'],required:true},
  content: {type:String,required:true,maxlength:12000},
  mode: {type:String,enum:['chat','jobs','draft'],default:'chat'},
  // Server-generated snapshots only. No executable actions or private profile data.
  recommendations: {type:[mongoose.Schema.Types.Mixed],default:undefined},
  jobs: {type:[mongoose.Schema.Types.Mixed],default:undefined},
  draft: {type:mongoose.Schema.Types.Mixed,default:undefined}
},{timestamps:{createdAt:true,updatedAt:false}});
const schema = new mongoose.Schema({
  owner:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,immutable:true},
  role:{type:String,enum:['customer','professional'],required:true,immutable:true},
  title:{type:String,required:true,trim:true,maxlength:100},
  messages:{type:[messageSchema],default:[]}
},{timestamps:true});
schema.index({owner:1,role:1,updatedAt:-1,_id:-1});
module.exports=mongoose.model('AIConversation',schema);
