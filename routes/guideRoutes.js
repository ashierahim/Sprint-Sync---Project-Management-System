const express = require('express');
const router = express.Router();
const { isLoggedIn } = require('../middleware/authMiddleware');
const guideController = require('../controllers/guideController');

// CORRECT: Keep only this single route definition for the dashboard
router.get('/dashboard', isLoggedIn, guideController.getDashboard);
router.get('/teams/:id', isLoggedIn, guideController.getTeamDetailPage);
// @route   GET /guide/teams/:id/backlog
// @desc    View the backlog for an assigned team
router.get('/teams/:id/backlog', isLoggedIn, guideController.getTeamBacklog);
// @route   GET /guide/proposals
// @desc    View and manage proposals for assigned teams
router.get('/proposals', isLoggedIn, guideController.getProposalsPage);

// Guide approves a proposal
router.post('/proposals/:id/approve', isLoggedIn, guideController.approveProposal);

// --- ADD THIS ROUTE ---
// Guide rejects a proposal
router.post('/proposals/:id/reject', isLoggedIn, guideController.rejectProposal);
// @route   POST /guide/logs/:id/feedback
// @desc    Add feedback to a daily log
router.post('/logs/:id/feedback', isLoggedIn, guideController.addLogFeedback);

module.exports = router;