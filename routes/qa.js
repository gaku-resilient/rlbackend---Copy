const express = require('express');
const router = express.Router();
const { QA } = require('../models');
const { authenticateToken } = require('../middleware');

/**
 * @swagger
 * /api/qa:
 *   get:
 *     summary: Get all Q&A threads
 *     tags: [QA]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term
 *       - in: query
 *         name: tag
 *         schema:
 *           type: string
 *         description: Filter by tag
 *     responses:
 *       200:
 *         description: List of Q&A threads
 *       500:
 *         description: Server error
 */
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const { search, tag } = req.query;
    let query = {};

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { question: { $regex: search, $options: 'i' } }
      ];
    }

    if (tag) {
      query.tags = { $in: [tag] };
    }

    const threads = await QA.find(query)
      .populate('askedBy', 'username')
      .populate('answers.answeredBy', 'username')
      .sort({ isPinned: -1, createdAt: -1 });

    res.json(threads);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/qa:
 *   post:
 *     summary: Create new Q&A thread
 *     tags: [QA]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - question
 *             properties:
 *               title:
 *                 type: string
 *               question:
 *                 type: string
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       201:
 *         description: Question posted successfully
 *       500:
 *         description: Server error
 */
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { title, question, tags } = req.body;

    const qa = new QA({
      title,
      question,
      askedBy: req.user.id,
      tags: tags || []
    });

    await qa.save();
    await qa.populate('askedBy', 'username');

    res.status(201).json({ message: 'Question posted successfully', qa });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/qa/{id}/answer:
 *   post:
 *     summary: Add answer to Q&A thread
 *     tags: [QA]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Q&A thread ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - answer
 *             properties:
 *               answer:
 *                 type: string
 *     responses:
 *       200:
 *         description: Answer added successfully
 *       404:
 *         description: Question not found
 *       500:
 *         description: Server error
 */
router.post('/:id/answer', authenticateToken, async (req, res, next) => {
  try {
    const { answer } = req.body;

    const qa = await QA.findById(req.params.id);
    if (!qa) {
      return res.status(404).json({ message: 'Question not found' });
    }

    qa.answers.push({
      answer,
      answeredBy: req.user.id
    });

    await qa.save();
    await qa.populate('answers.answeredBy', 'username');

    res.json({ message: 'Answer added successfully', qa });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
