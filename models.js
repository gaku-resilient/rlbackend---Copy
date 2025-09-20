const mongoose = require('mongoose');

// ...existing code for userSchema, vedaSchema, qaSchema...

// User Schema
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  progress: [{
    vedaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Veda' },
    completedChapters: [Number],
    lastAccessed: { type: Date, default: Date.now },
    progressPercentage: { type: Number, default: 0 }
  }],
  badges: [String],
  createdAt: { type: Date, default: Date.now }
});

// Veda Schema
const vedaSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  chapters: [{
    chapterNumber: Number,
    title: String,
    content: String,
    philosophicalInsights: [String],
    lifeApplications: [String]
  }],
  totalChapters: Number,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now }
});

// Q&A Schema
const qaSchema = new mongoose.Schema({
  title: String,
  question: String,
  askedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  answers: [{
    answer: String,
    answeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    upvotes: { type: Number, default: 0 },
    downvotes: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now }
  }],
  tags: [String],
  isPinned: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Veda = mongoose.model('Veda', vedaSchema);
const QA = mongoose.model('QA', qaSchema);

module.exports = { User, Veda, QA };
