const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const { isLoggedIn } = require('../middleware/authMiddleware'); // 1. Changed back to isLoggedIn
const upload = require('../config/multer-config');

// 2. All middleware is now 'isLoggedIn'
router.get('/dashboard', isLoggedIn, studentController.getDashboard);
router.post('/tasks', isLoggedIn, studentController.createTask);
router.post('/tasks/:id/status', isLoggedIn, studentController.updateTaskStatus);
router.post('/tasks/:id/move', isLoggedIn, studentController.moveTaskToCurrentSprint);

router.get('/backlog', isLoggedIn, studentController.getBacklogPage);
router.post('/backlog', isLoggedIn, studentController.createBacklogItem);
router.get('/backlog/:id/plan', isLoggedIn, studentController.getPlanTaskPage);

router.get('/sprint-planning', isLoggedIn, studentController.getSprintPlanningPage);
router.get('/past-sprints', isLoggedIn, studentController.getPastSprints);

router.get('/proposal', isLoggedIn, studentController.getProposalPage);
router.post('/proposal', isLoggedIn, studentController.submitProposal);
router.get('/proposal/edit', isLoggedIn, studentController.getEditProposalPage);
router.post('/proposal/update', isLoggedIn, studentController.updateProposal);

router.get('/daily-log', isLoggedIn, studentController.getDailyLogPage);
router.post('/daily-log', isLoggedIn, studentController.submitDailyLog);

router.get('/upload', isLoggedIn, studentController.getUploadPage);
router.post('/upload', isLoggedIn, upload, studentController.postUpload);

router.get('/sprints', isLoggedIn, studentController.getSprintsPage);
router.post('/sprints', isLoggedIn, studentController.createSprint);

module.exports = router;