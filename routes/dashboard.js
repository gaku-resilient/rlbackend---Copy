const express = require('express');
const router = express.Router();
const { User, Veda } = require('../models');
const { authenticateToken } = require('../middleware');

/**
 * @swagger
 * /api/dashboard/stats:
 *   get:
 *     summary: Get dashboard stats for the logged-in user
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard stats
 *       500:
 *         description: Server error
 */
router.get('/stats', authenticateToken, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('progress.vedaId', 'name');
    const totalVedas = await Veda.countDocuments();

    const stats = {
      totalVedas,
      completedVedas: user.progress.filter(p => p.progressPercentage === 100).length,
      inProgressVedas: user.progress.filter(p => p.progressPercentage > 0 && p.progressPercentage < 100).length,
      badges: user.badges.length,
      recentActivity: user.progress
        .sort((a, b) => new Date(b.lastAccessed) - new Date(a.lastAccessed))
        .slice(0, 5)
    };

    res.json(stats);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
