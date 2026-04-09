const express = require('express');
const router = express.Router();
const Translation = require('../models/Translation');

// POST - Save translation
router.post('/translations', async (req, res) => {
    try {
        const translation = await Translation.create(req.body);
        res.status(201).json({
            success: true,
            data: translation
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// GET - All translations
router.get('/translations', async (req, res) => {
    try {
        const { limit = 50 } = req.query;
        const translations = await Translation.find()
            .sort({ timestamp: -1 })
            .limit(parseInt(limit));
        
        res.json({
            success: true,
            data: translations
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// GET - Recent translations
router.get('/translations/recent', async (req, res) => {
    try {
        const { limit = 5 } = req.query;
        const translations = await Translation.find()
            .sort({ timestamp: -1 })
            .limit(parseInt(limit));
        
        res.json({
            success: true,
            data: translations
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// GET - Stats
router.get('/stats', async (req, res) => {
    try {
        const total = await Translation.countDocuments();
        const avgConfidence = await Translation.aggregate([
            { $group: { _id: null, avg: { $avg: '$confidence' } } }
        ]);
        
        res.json({
            success: true,
            data: {
                totalTranslations: total,
                averageConfidence: avgConfidence[0]?.avg.toFixed(2) || 0
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// GET - Health check
router.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date()
    });
});

module.exports = router;