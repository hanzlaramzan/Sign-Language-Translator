const mongoose = require('mongoose');

const translationSchema = new mongoose.Schema({
    sign: {
        type: String,
        required: true
    },
    hindiTranslation: {
        type: String,
        required: true
    },
    confidence: {
        type: Number,
        required: true
    },
    userId: {
        type: String,
        default: 'anonymous'
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Translation', translationSchema);