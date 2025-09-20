const express = require('express');
const router = express.Router();
const { Veda, User } = require('../models');
const { authenticateToken, requireAdmin } = require('../middleware');

/**
 * @swagger
 * /api/vedas:
 *   get:
 *     summary: Get all Vedas with user progress
 *     tags: [Vedas]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of Vedas with progress
 *       500:
 *         description: Server error
 */
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const vedas = await Veda.find().select('name description totalChapters createdAt');
    const user = await User.findById(req.user.id);

    const vedasWithProgress = vedas.map(veda => {
      const progress = user.progress.find(p => p.vedaId.toString() === veda._id.toString());
      return {
        ...veda.toObject(),
        progress: progress ? {
          completedChapters: progress.completedChapters.length,
          totalChapters: veda.totalChapters,
          progressPercentage: progress.progressPercentage,
          lastAccessed: progress.lastAccessed
        } : {
          completedChapters: 0,
          totalChapters: veda.totalChapters,
          progressPercentage: 0,
          lastAccessed: null
        }
      };
    });

    res.json(vedasWithProgress);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/vedas/{id}:
 *   get:
 *     summary: Get specific Veda with chapters
 *     tags: [Vedas]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Veda ID
 *     responses:
 *       200:
 *         description: Veda details
 *       404:
 *         description: Veda not found
 *       500:
 *         description: Server error
 */
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const veda = await Veda.findById(req.params.id);
    if (!veda) {
      return res.status(404).json({ message: 'Veda not found' });
    }

    const user = await User.findById(req.user.id);
    const progress = user.progress.find(p => p.vedaId.toString() === veda._id.toString());

    res.json({
      ...veda.toObject(),
      userProgress: progress || {
        completedChapters: [],
        progressPercentage: 0,
        lastAccessed: null
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/vedas:
 *   post:
 *     summary: Add new Veda (Admin only)
 *     tags: [Vedas]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - chapters
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               chapters:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       201:
 *         description: Veda added successfully
 *       403:
 *         description: Admin access required
 *       500:
 *         description: Server error
 */
router.post('/', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { name, description, chapters } = req.body;

    const veda = new Veda({
      name,
      description,
      chapters,
      totalChapters: chapters.length,
      createdBy: req.user.id
    });

    await veda.save();
    res.status(201).json({ message: 'Veda added successfully', veda });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/vedas/{vedaId}/progress:
 *   post:
 *     summary: Update chapter progress for a Veda
 *     tags: [Vedas]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: vedaId
 *         required: true
 *         schema:
 *           type: string
 *         description: Veda ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - chapterNumber
 *               - completed
 *             properties:
 *               chapterNumber:
 *                 type: number
 *               completed:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Progress updated
 *       404:
 *         description: Veda not found
 *       500:
 *         description: Server error
 */
router.post('/:vedaId/progress', authenticateToken, async (req, res, next) => {
  try {
    const { vedaId } = req.params;
    const { chapterNumber, completed } = req.body;

    const user = await User.findById(req.user.id);
    const veda = await Veda.findById(vedaId);

    if (!veda) {
      return res.status(404).json({ message: 'Veda not found' });
    }

    let progress = user.progress.find(p => p.vedaId.toString() === vedaId);

    if (!progress) {
      progress = {
        vedaId,
        completedChapters: [],
        lastAccessed: new Date(),
        progressPercentage: 0
      };
      user.progress.push(progress);
    }

    if (completed && !progress.completedChapters.includes(chapterNumber)) {
      progress.completedChapters.push(chapterNumber);
    } else if (!completed) {
      progress.completedChapters = progress.completedChapters.filter(ch => ch !== chapterNumber);
    }

    progress.progressPercentage = Math.round((progress.completedChapters.length / veda.totalChapters) * 100);
    progress.lastAccessed = new Date();

    // Award badges
    if (progress.progressPercentage === 100 && !user.badges.includes(`${veda.name} Master`)) {
      user.badges.push(`${veda.name} Master`);
    }

    await user.save();

    res.json({ 
      message: 'Progress updated', 
      progress: progress,
      badges: user.badges 
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
