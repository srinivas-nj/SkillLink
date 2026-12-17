const Notification=require('../models/Notification');
async function notifyMessage(req,message){
 try {
 const recipient=message.receiverId;
 const result = await Notification.updateOne({recipient,eventKey:'message:'+message.id},{$setOnInsert:{title:'New message',body:message.text.slice(0,180),conversationId:message.conversationId}},{upsert:true,setDefaultsOnInsert:true});
 req.app.get('io')?.to('user:'+recipient).emit('notification:changed');
 if(result.upsertedCount) { const item=await Notification.findById(result.upsertedId).lean(); if(item) req.app.get('io')?.to('user:'+recipient).emit('notification:new',item); }
 } catch(e){console.error('Notification delivery failed:',e.message);}
}
async function notifyBooking(req, booking, event, recipient, title, body) {
 try {
 const eventKey = `booking:${booking._id}:${event}`;
 const result = await Notification.updateOne({recipient,eventKey},{$setOnInsert:{title,body,bookingId:String(booking._id)}},{upsert:true,setDefaultsOnInsert:true});
 req.app.get('io')?.to('user:'+recipient).emit('notification:changed');
 if(result.upsertedCount) { const item=await Notification.findById(result.upsertedId).lean(); if(item) req.app.get('io')?.to('user:'+recipient).emit('notification:new',item); }
 } catch(e){console.error('Booking notification delivery failed:',e.message);}
}
async function notifyApplication(req, application, request, event, recipient, title, body) {
 try {
 const eventKey = `application:${application._id}:${event}`;
 const result = await Notification.updateOne({recipient,eventKey},{$setOnInsert:{title,body,requestId:String(request._id),applicationId:String(application._id)}},{upsert:true,setDefaultsOnInsert:true});
 req.app.get('io')?.to('user:'+recipient).emit('notification:changed');
 if(result.upsertedCount) { const item=await Notification.findById(result.upsertedId).lean(); if(item) req.app.get('io')?.to('user:'+recipient).emit('notification:new',item); }
 } catch(e){console.error('Application notification delivery failed:',e.message);}
}
async function notifyNewRequest(req, request) {
 try {
 const User=require('../models/User');
 const profession=({'Painting':'Painter','AC Repair':'AC Technician','Cleaning':'Cleaning Professional'})[request.category]||request.category;
 const cursor=User.find({role:'professional',suspended:{$ne:true},profession,'professionalPreferences.jobNotifications':{$ne:false}}).select('_id').lean().cursor();
 for await (const user of cursor) {
  try {
   const recipient=user._id;
   const eventKey=`request:${request._id}:posted`;
   const result=await Notification.updateOne({recipient,eventKey},{$setOnInsert:{title:'New matching service request',body:`${request.title} · ${request.category} · ${request.location}`.slice(0,300),requestId:String(request._id)}},{upsert:true,setDefaultsOnInsert:true});
   if(result.upsertedCount){const item=await Notification.findById(result.upsertedId).lean();const room=req.app.get('io')?.to('user:'+recipient);room?.emit('notification:changed');if(item)room?.emit('notification:new',item);}
  }catch(e){console.error('Matching request notification failed:',e.message);}
 }
 }catch(e){console.error('Request notification lookup failed:',e.message);}
}
async function notifyCancelledRequest(req, request) {
 try {
  const Application=require('../models/ServiceApplication');
  const cursor=Application.find({request:request._id,status:'Submitted'}).select('_id professional').lean().cursor();
  for await (const application of cursor) {
   await notifyApplication(req,application,request,'request-cancelled',application.professional,'Service request cancelled',`${req.user.name} cancelled the request for ${request.title}.`);
  }
 }catch(e){console.error('Request cancellation notification failed:',e.message);}
}
module.exports={notifyMessage,notifyBooking,notifyApplication,notifyNewRequest,notifyCancelledRequest};
