const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const Ticket = require('../models/SupportTicket');
const AI = require('../models/AIConversation');
const ollama = require('./ollamaService');
const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const configs = { payments: [Payment, 'booking customer professional amount currency mode orderId paymentId status paidAt createdAt', ['Pending', 'Paid']], reviews: [Review, 'booking customer professional rating comment customerName service createdAt', ['1', '2', '3', '4', '5']], tickets: [Ticket, 'owner category subject description status createdAt updatedAt', ['Open', 'In progress', 'Resolved', 'Closed']] };
async function paymentList(q) {
    const status = q.status || 'all'; if (!['all', 'Pending', 'Paid'].includes(status)) throw fail('Invalid filter');
    const page = Math.max(1, Math.min(10000, parseInt(q.page, 10) || 1));
    const pipeline = [{ $match: { status: 'Completed', price: { $gte: 1, $lte: 10000000 } } }, { $lookup: { from: Payment.collection.name, localField: '_id', foreignField: 'booking', as: 'payment' } }, { $set: { payment: { $arrayElemAt: ['$payment', 0] } } }, { $project: { customer: 1, professional: 1, booking: '$_id', amount: { $ifNull: ['$payment.amount', { $multiply: ['$price', 100] }] }, currency: { $ifNull: ['$payment.currency', 'INR'] }, mode: { $ifNull: ['$payment.mode', 'test'] }, status: { $ifNull: ['$payment.status', 'Pending'] }, orderId: '$payment.orderId', paymentId: '$payment.paymentId', paidAt: '$payment.paidAt', createdAt: { $ifNull: ['$payment.createdAt', { $ifNull: ['$completedAt', '$updatedAt'] }] } } }, { $facet: { rows: [...(status === 'all' ? [] : [{ $match: { status } }]), { $sort: { createdAt: -1, _id: -1 } }, { $skip: (page - 1) * 20 }, { $limit: 20 }], total: [...(status === 'all' ? [] : [{ $match: { status } }]), { $count: 'count' }], summary: [{ $group: { _id: { mode: '$mode', status: '$status', currency: '$currency' }, amount: { $sum: '$amount' }, count: { $sum: 1 } } }] } }];
    const [result] = await Booking.aggregate(pipeline); const rows = await Booking.populate(result.rows, [{ path: 'customer', select: 'name' }, { path: 'professional', select: 'name' }]); const total = result.total[0]?.count || 0; return { rows, total, page, pages: Math.max(1, Math.ceil(total / 20)), summary: result.summary };
}
async function list(kind, q) {
    if (kind === 'payments') return paymentList(q);
    const [Model, fields, statuses] = configs[kind]; const filter = {};
    if (q.status && q.status !== 'all') { if (!statuses.includes(q.status)) throw fail('Invalid filter'); filter[kind === 'reviews' ? 'rating' : 'status'] = kind === 'reviews' ? Number(q.status) : q.status; }
    const page = Math.max(1, Math.min(10000, parseInt(q.page, 10) || 1));
    let query = Model.find(filter).select(fields).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 20).limit(20);
    for (const field of kind === 'tickets' ? ['owner'] : ['customer', 'professional']) query = query.populate(field, 'name');
    const [rows, total] = await Promise.all([query.lean(), Model.countDocuments(filter)]);
    let summary = [];
    if (kind === 'payments') summary = await Payment.aggregate([{ $group: { _id: { mode: '$mode', status: '$status', currency: '$currency' }, amount: { $sum: '$amount' }, count: { $sum: 1 } } }]);
    return { rows, total, page, pages: Math.max(1, Math.ceil(total / 20)), summary };
}
async function updateTicket(id, body) { if (!/^[a-f0-9]{24}$/i.test(id) || !['In progress', 'Resolved', 'Closed'].includes(body?.status)) throw fail('Invalid ticket update'); const ticket = await Ticket.findOneAndUpdate({ _id: id, status: { $ne: 'Closed' } }, { $set: { status: body.status } }, { returnDocument: 'after', runValidators: true }).select('status'); if (!ticket) throw fail('Ticket missing or closed', 404); return { ticket }; }
async function ai() { const [conversations, active, usage, health] = await Promise.all([AI.countDocuments(), AI.countDocuments({ updatedAt: { $gte: new Date(Date.now() - 86400000) } }), AI.aggregate([{ $unwind: '$messages' }, { $match: { 'messages.role': 'assistant' } }, { $group: { _id: '$messages.mode', count: { $sum: 1 } } }]), ollama.health().catch(() => null)]); return { conversations, active, usage, health }; }
module.exports = { list, updateTicket, ai };
