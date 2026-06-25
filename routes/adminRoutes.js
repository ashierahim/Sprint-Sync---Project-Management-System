const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { isAdmin } = require('../middleware/authMiddleware'); // Import the middleware

// Add the 'isAdmin' middleware to each route
router.get('/dashboard', isAdmin, adminController.getDashboard);
router.post('/approve/:id', isAdmin, adminController.approveUser);
router.post('/reject/:id', isAdmin, adminController.rejectUser);
router.get('/teams/new', isAdmin, adminController.getCreateTeamPage);
router.post('/teams', isAdmin, adminController.postCreateTeam);
// @route   GET /admin/teams
// @desc    Display a list of all teams
router.get('/teams', isAdmin, adminController.getTeamsListPage);

// @route   GET /admin/teams/:id
// @desc    Display a detailed view of a single team's progress
router.get('/teams/:id', isAdmin, adminController.getTeamDetailPage);
router.get('/teams/:id/edit', isAdmin, adminController.getEditTeamPage);
router.post('/teams/:id/update', isAdmin, adminController.updateTeam);
router.post('/teams/:id/delete', isAdmin, adminController.deleteTeam);
// @route   GET /admin/teams/:id/backlog
// @desc    View the backlog for a specific team
router.get('/teams/:id/backlog', isAdmin, adminController.getTeamBacklog);
// @route   GET /admin/proposals
// @desc    View and manage all project proposals
router.get('/proposals', isAdmin, adminController.getProposalsPage);
router.post('/proposals/:id/approve', isAdmin, adminController.approveProposal);
router.post('/proposals/:id/reject', isAdmin, adminController.rejectProposal);
// @route   GET /admin/analytics
// @desc    Display overall project analytics
router.get('/analytics', isAdmin, adminController.getAnalyticsPage);
// @route   GET /admin/teams/:id/report
// @desc    Generate a printable evaluation report for a team
router.get('/teams/:id/report', isAdmin, adminController.getEvaluationReport);
// @route   GET /admin/settings
// @desc    Display the settings page
router.get('/settings', isAdmin, adminController.getSettingsPage);

// @route   POST /admin/settings
// @desc    Update a setting
router.post('/settings', isAdmin, adminController.updateSetting);

module.exports = router;