// --- IMPORTS ---
const Team = require('../models/Team');
const Sprint = require('../models/Sprint');
const Task = require('../models/Task');
const BacklogItem = require('../models/BacklogItem');
const Proposal = require('../models/Proposal');
const Domain = require('../models/Domain');
const DailyLog = require('../models/DailyLog');
const Deliverable = require('../models/Deliverable');
const Setting = require('../models/Setting');
const { getTaskStatusInfo } = require('../helpers/taskHelper');

// --- DASHBOARD ---
// exports.getDashboard = async (req, res) => {
//     try {
//         const studentId = req.session.user.profileId;
//         const startOfToday = new Date();
//         startOfToday.setHours(0, 0, 0, 0);
//         const endOfToday = new Date();
//         endOfToday.setHours(23, 59, 59, 999);

//         const team = await Team.findOne({ students: studentId });
//         const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });

//         let activeSprint = null;
//         if (team && sprintSetting && sprintSetting.value === 'team') {
//             activeSprint = await Sprint.findOne({
//                 team: team._id,
//                 startDate: { $lte: endOfToday },
//                 endDate: { $gte: startOfToday },
//                 status: 'Active'
//             });
//         } else if (sprintSetting && sprintSetting.value === 'global') {
//             activeSprint = await Sprint.findOne({
//                 team: { $exists: false },
//                 startDate: { $lte: endOfToday },
//                 endDate: { $gte: startOfToday },
//                 status: 'Active'
//             });
//         }

//         let teamTasks = [], totalStoryPoints = 0, completedStoryPoints = 0, burndownChartData = null, deliverables = [];
//         let overallTotalPoints = 0, overallCompletedPoints = 0, teamTotalPlannedPoints = 0;

//         if (team) {
//             const allSprints = await Sprint.find({});
//             overallTotalPoints = allSprints.reduce((sum, sprint) => sum + (sprint.capacity || 0), 0);
            
//             const allCompletedTasks = await Task.find({ team: team._id, status: 'Done' });
//             overallCompletedPoints = allCompletedTasks.reduce((sum, task) => sum + (task.storyPoints || 0), 0);

//             if (sprintSetting && sprintSetting.value === 'team') {
//                 const teamSprints = await Sprint.find({ team: team._id });
//                 teamTotalPlannedPoints = teamSprints.reduce((sum, sprint) => sum + (sprint.capacity || 0), 0);
//             }

//             deliverables = await Deliverable.find({ team: team._id }).populate('uploadedBy', 'name').sort({ createdAt: -1 });

//             if (activeSprint) {
//                 teamTasks = await Task.find({ team: team._id, sprint: activeSprint._id }).populate('assignedTo', 'name');
                
//                 teamTasks = teamTasks.map(task => {
//                     task.realtimeStatus = getTaskStatusInfo(task, activeSprint);
//                     return task;
//                 });

//                 totalStoryPoints = teamTasks.reduce((sum, task) => sum + (task.storyPoints || 0), 0);
//                 completedStoryPoints = teamTasks.filter(task => task.status === 'Done').reduce((sum, task) => sum + (task.storyPoints || 0), 0);
                
//                 const sprintStartDate = new Date(activeSprint.startDate);
//                 const sprintEndDate = new Date(activeSprint.endDate);
//                 const labels = [], idealData = [], actualData = [];
//                 let remainingPoints = totalStoryPoints;
//                 const totalSprintDays = (sprintEndDate - sprintStartDate) / (1000 * 60 * 60 * 24) + 1;
//                 const idealBurnPerDay = totalStoryPoints / (totalSprintDays > 0 ? totalSprintDays : 1);

//                 for (let d = new Date(sprintStartDate); d <= sprintEndDate; d.setDate(d.getDate() + 1)) {
//                     if (d > endOfToday) break;
//                     labels.push(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
//                     const daysPassed = (d - sprintStartDate) / (1000 * 60 * 60 * 24);
//                     idealData.push(Math.round(totalStoryPoints - (daysPassed * idealBurnPerDay)));
//                     const pointsCompletedOnThisDay = teamTasks.filter(task => task.status === 'Done' && new Date(task.updatedAt).toDateString() === d.toDateString()).reduce((sum, task) => sum + (task.storyPoints || 0), 0);
//                     remainingPoints -= pointsCompletedOnThisDay;
//                     actualData.push(remainingPoints);
//                 }
                
//                 burndownChartData = {
//                     labels: JSON.stringify(labels),
//                     actualData: JSON.stringify(actualData),
//                     idealData: JSON.stringify(idealData),
//                 };
//             }
//         }

//         res.render('student/dashboard', {
//             title: 'Student Dashboard',
//             user: req.session.user,
//             team,
//             activeSprint,
//             teamTasks,
//             totalStoryPoints,
//             completedStoryPoints,
//             burndownChartData,
//             deliverables,
//             overallTotalPoints,
//             overallCompletedPoints,
//             teamTotalPlannedPoints,
//             sprintSetting: sprintSetting || { value: 'global' }
//         });

//     } catch (error) {
//         console.error("Error loading student dashboard:", error);
//         req.flash('error_msg', 'Could not load your dashboard.');
//         res.redirect('/login');
//     }
// };
// exports.getDashboard = async (req, res) => {
//     try {
//         const studentId = req.session.user.profileId;
//         const today = new Date();
//         today.setHours(0, 0, 0, 0);
//         const endOfToday = new Date();
// endOfToday.setHours(23, 59, 59, 999);

//         const team = await Team.findOne({ students: studentId });
//         const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });

//         let activeSprint;
//         if (team && sprintSetting && sprintSetting.value === 'team') {
//             activeSprint = await Sprint.findOne({
//                 team: team._id,
//                 startDate: { $lte: today },
//                 endDate: { $gte: today },
//                  status: { $in: ['Active', 'Pending'] } 
//             });
//         } else {
//             activeSprint = await Sprint.findOne({
//                 team: { $exists: false },
//                 startDate: { $lte: today },
//                 endDate: { $gte: today },
//                 status: { $in: ['Active', 'Pending'] }
//             });
//         }

//         let teamTasks = [], totalStoryPoints = 0, completedStoryPoints = 0, burndownChartData = null, deliverables = [];
//         let overallTotalPoints = 0, overallCompletedPoints = 0, teamTotalPlannedPoints = 0;

//         if (team) {
//             const allSprints = await Sprint.find({});
//             overallTotalPoints = allSprints.reduce((sum, sprint) => sum + (sprint.capacity || 0), 0);
            
//             const allCompletedTasks = await Task.find({ team: team._id, status: 'Done' });
//             overallCompletedPoints = allCompletedTasks.reduce((sum, task) => sum + (task.storyPoints || 0), 0);

//             if (sprintSetting && sprintSetting.value === 'team') {
//                 const teamSprints = await Sprint.find({ team: team._id });
//                 teamTotalPlannedPoints = teamSprints.reduce((sum, sprint) => sum + (sprint.capacity || 0), 0);
//             }

//             deliverables = await Deliverable.find({ team: team._id }).populate('uploadedBy', 'name').sort({ createdAt: -1 });

//             if (activeSprint) {
//                 teamTasks = await Task.find({ team: team._id, sprint: activeSprint._id }).populate('assignedTo', 'name');
//                 teamTasks.forEach(task => {
//                     task.realtimeStatus = getTaskStatusInfo(task, activeSprint);
//                 });

//                 totalStoryPoints = teamTasks.reduce((sum, task) => sum + (task.storyPoints || 0), 0);
//                 completedStoryPoints = teamTasks.filter(task => task.status === 'Done').reduce((sum, task) => sum + (task.storyPoints || 0), 0);
                
//                 // --- BURNDOWN CHART CALCULATION BLOCK ---
//                 const sprintStartDate = new Date(activeSprint.startDate);
//                 const sprintEndDate = new Date(activeSprint.endDate);
//                 const labels = [], idealData = [], actualData = [];
//                 let remainingPoints = totalStoryPoints;
//                 const totalSprintDays = (sprintEndDate - sprintStartDate) / (1000 * 60 * 60 * 24) + 1;
//                 const idealBurnPerDay = totalStoryPoints / (totalSprintDays > 0 ? totalSprintDays : 1);

//                 for (let d = new Date(sprintStartDate); d <= sprintEndDate; d.setDate(d.getDate() + 1)) {
//                     if (d > new Date()) break;
//                     labels.push(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
//                     const daysPassed = (d - sprintStartDate) / (1000 * 60 * 60 * 24);
//                     idealData.push(Math.round(totalStoryPoints - (daysPassed * idealBurnPerDay)));
//                     const pointsCompletedOnThisDay = teamTasks.filter(task => task.status === 'Done' && new Date(task.updatedAt).toDateString() === d.toDateString()).reduce((sum, task) => sum + (task.storyPoints || 0), 0);
//                     remainingPoints -= pointsCompletedOnThisDay;
//                     actualData.push(remainingPoints);
//                 }
//                 burndownChartData = {
//                     labels: JSON.stringify(labels),
//                     actualData: JSON.stringify(actualData),
//                     idealData: JSON.stringify(idealData),
//                 };
//                 // --- END OF CALCULATION ---
//             }
//         }
        
//         // --- If the bug persists, this log will tell us why ---
//         console.log('Data being sent to view:', { 
//             hasActiveSprint: !!activeSprint, 
//             hasBurndownData: !!burndownChartData 
//         });

//         res.render('student/dashboard', {
//             title: 'Student Dashboard',
//             user: req.session.user,
//             team,
//             activeSprint,
//             teamTasks,
//             totalStoryPoints,
//             completedStoryPoints,
//             burndownChartData, // <-- Ensure this is passed
//             deliverables,
//             overallTotalPoints,
//             overallCompletedPoints,
//             teamTotalPlannedPoints,
//             sprintSetting: sprintSetting || { value: 'global' }
//         });

//     } catch (error) {
//         console.error("Error loading student dashboard:", error);
//         req.flash('error_msg', 'Could not load your dashboard.');
//         res.redirect('/login');
//     }
// };
exports.getDashboard = async (req, res) => {
    try {
        const studentId = req.session.user.profileId;
        const today = new Date();
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const endOfToday = new Date();
        endOfToday.setHours(23, 59, 59, 999);

        const team = await Team.findOne({ students: studentId });
        const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });

        let activeSprint;
        if (team && sprintSetting && sprintSetting.value === 'team') {
            activeSprint = await Sprint.findOne({
                team: team._id,
                startDate: { $lte: endOfToday },
                endDate: { $gte: startOfToday },
                status: { $in: ['Active', 'Pending'] }
            });
        } else {
            activeSprint = await Sprint.findOne({
                team: { $exists: false },
                startDate: { $lte: endOfToday },
                endDate: { $gte: startOfToday },
                status: { $in: ['Active', 'Pending'] }
            });
        }

        let teamTasks = [], totalStoryPoints = 0, completedStoryPoints = 0, burndownChartData = null, deliverables = [];
        let overallTotalPoints = 0, overallCompletedPoints = 0, teamTotalPlannedPoints = 0;

        if (team) {
            const allSprints = await Sprint.find({});
            overallTotalPoints = allSprints.reduce((sum, sprint) => sum + (sprint.capacity || 0), 0);
            
            const allCompletedTasks = await Task.find({ team: team._id, status: 'Done' });
            overallCompletedPoints = allCompletedTasks.reduce((sum, task) => sum + (task.storyPoints || 0), 0);

            if (sprintSetting && sprintSetting.value === 'team') {
                const teamSprints = await Sprint.find({ team: team._id });
                teamTotalPlannedPoints = teamSprints.reduce((sum, sprint) => sum + (sprint.capacity || 0), 0);
            }

            deliverables = await Deliverable.find({ team: team._id }).populate('uploadedBy', 'name').sort({ createdAt: -1 });

            if (activeSprint) {
                teamTasks = await Task.find({ team: team._id, sprint: activeSprint._id }).populate('assignedTo', 'name');
                teamTasks.forEach(task => {
                    task.realtimeStatus = getTaskStatusInfo(task, activeSprint);
                });
                
                // --- KEY CHANGE ---
                // Base progress on the sprint's total capacity
                totalStoryPoints = activeSprint.capacity; 
                completedStoryPoints = teamTasks.filter(task => task.status === 'Done').reduce((sum, task) => sum + (task.storyPoints || 0), 0);
                
                // --- BURNDOWN CHART CORRECTION ---
                const sprintStartDate = new Date(activeSprint.startDate);
                const sprintEndDate = new Date(activeSprint.endDate);
                const labels = [], idealData = [], actualData = [];

                let remainingPoints = activeSprint.capacity; // Start from full capacity
                const totalSprintDays = (sprintEndDate - sprintStartDate) / (1000 * 60 * 60 * 24) + 1;
                const idealBurnPerDay = activeSprint.capacity / (totalSprintDays > 0 ? totalSprintDays : 1);

                for (let d = new Date(sprintStartDate); d <= sprintEndDate; d.setDate(d.getDate() + 1)) {
                    if (d > today) break;
                    labels.push(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
                    const daysPassed = (d - sprintStartDate) / (1000 * 60 * 60 * 24);
                    idealData.push(Math.round(activeSprint.capacity - (daysPassed * idealBurnPerDay)));
                    const pointsCompletedOnThisDay = teamTasks.filter(task => task.status === 'Done' && new Date(task.updatedAt).toDateString() === d.toDateString()).reduce((sum, task) => sum + (task.storyPoints || 0), 0);
                    remainingPoints -= pointsCompletedOnThisDay;
                    actualData.push(remainingPoints);
                }
                burndownChartData = {
                    labels: JSON.stringify(labels),
                    actualData: JSON.stringify(actualData),
                    idealData: JSON.stringify(idealData),
                };
            }
        }

        res.render('student/dashboard', {
            title: 'Student Dashboard',
            user: req.session.user,
            team,
            activeSprint,
            teamTasks,
            totalStoryPoints,
            completedStoryPoints,
            burndownChartData,
            deliverables,
            overallTotalPoints,
            overallCompletedPoints,
            teamTotalPlannedPoints,
            sprintSetting: sprintSetting || { value: 'global' }
        });

    } catch (error) {
        console.error("Error loading student dashboard:", error);
        req.flash('error_msg', 'Could not load your dashboard.');
        res.redirect('/login');
    }
};
// --- TASK & DELIVERABLE MANAGEMENT ---
exports.createTask = async (req, res) => {
    try {
        const { description, storyPoints, sprintId, teamId, backlogItemId } = req.body;
        const errorRedirectPath = backlogItemId ? `/student/backlog/${backlogItemId}/plan` : '/student/dashboard';
        const newStoryPoints = parseInt(storyPoints, 10);

        if (isNaN(newStoryPoints) || newStoryPoints <= 0) {
            req.flash('error_msg', 'Story Points must be a valid number greater than 0.');
            return res.redirect(errorRedirectPath);
        }

        const sprint = await Sprint.findById(sprintId);
        if (!sprint) {
            req.flash('error_msg', 'Active sprint not found.');
            return res.redirect(errorRedirectPath);
        }

        const tasks = await Task.find({ team: teamId, sprint: sprintId });
        const currentLoad = tasks.reduce((sum, task) => sum + (task.storyPoints || 0), 0);
        if ((currentLoad + newStoryPoints) > sprint.capacity) {
            req.flash('error_msg', `Cannot add task. Exceeds sprint capacity of ${sprint.capacity}.`);
            return res.redirect(errorRedirectPath);
        }

        const newTask = new Task({
            description,
            storyPoints: newStoryPoints,
            sprint: sprintId,
            team: teamId,
            assignedTo: req.session.user.profileId
        });
        await newTask.save();

        if (backlogItemId) {
            await BacklogItem.findByIdAndUpdate(backlogItemId, { status: 'In Sprint' });
        }

        req.flash('success_msg', 'Task added successfully!');
        const successRedirectPath = backlogItemId ? '/student/sprint-planning' : '/student/dashboard';
        res.redirect(successRedirectPath);

    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'An error occurred while creating the task.');
        res.redirect('/student/dashboard');
    }
};

exports.updateTaskStatus = async (req, res) => {
    try {
        const taskId = req.params.id;
        const newStatus = req.body.status;
        const studentId = req.session.user.profileId;
        const team = await Team.findOne({ students: studentId });

        if (!team) {
            req.flash('error_msg', 'You are not part of a team.');
            return res.redirect('/student/dashboard');
        }

        const task = await Task.findOneAndUpdate(
            { _id: taskId, team: team._id },
            { status: newStatus, updatedAt: new Date() }
        );

        if (!task) {
            req.flash('error_msg', 'Task not found or it does not belong to your team.');
        }

        res.redirect('/student/dashboard');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'An error occurred while updating the task.');
        res.redirect('/student/dashboard');
    }
};

exports.getUploadPage = async (req, res) => {
    try {
        const team = await Team.findOne({ students: req.session.user.profileId });
        let tasks = [];
        if (team) {
            tasks = await Task.find({ team: team._id });
        }
        res.render('student/upload', { 
            title: 'Upload Deliverable', 
            user: req.session.user,
            tasks, 
            team 
        });
    } catch (error) {
        req.flash('error_msg', 'Could not load upload page.');
        res.redirect('/student/dashboard');
    }
};
exports.postUpload = async (req, res) => {
    try {
        if (!req.file) {
            req.flash('error_msg', 'No file was selected. Please choose a file to upload.');
            return res.redirect('/student/upload');
        }
        const { teamId, taskId } = req.body;
        const newDeliverable = new Deliverable({
            fileName: req.file.originalname,
            filePath: req.file.path,
            fileType: req.file.mimetype,
            uploadedBy: req.session.user.profileId,
            team: teamId,
            task: taskId || null
        });
        await newDeliverable.save();
        req.flash('success_msg', 'File uploaded successfully!');
        res.redirect('/student/dashboard');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'An error occurred during file upload.');
        res.redirect('/student/upload');
    }
};

// --- PROPOSAL MANAGEMENT ---
exports.getProposalPage = async (req, res) => {
    try {
        const team = await Team.findOne({ students: req.session.user.profileId });
        let existingProposal = null;
        if (team) {
            existingProposal = await Proposal.findOne({ team: team._id }).populate('domain');
        }
        const domains = await Domain.find({});
        res.render('student/proposal', { 
            title: 'Project Proposal', 
            user: req.session.user,
            proposal: existingProposal, 
            team, 
            domains 
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Could not load proposal page.');
        res.redirect('/student/dashboard');
    }
};
exports.submitProposal = async (req, res) => {
    try {
        const { title, description, domain, teamId } = req.body;
        if (!teamId) {
            req.flash('error_msg', 'You must be part of a team to submit a proposal.');
            return res.redirect('/student/proposal');
        }
        const existingProposal = await Proposal.findOne({ team: teamId });
        if (existingProposal) {
            req.flash('error_msg', 'Your team has already submitted a proposal.');
            return res.redirect('/student/proposal');
        }
        const newProposal = new Proposal({ title, description, domain, team: teamId });
        await newProposal.save();
        req.flash('success_msg', 'Your proposal has been submitted for approval.');
        res.redirect('/student/proposal');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'An error occurred while submitting your proposal.');
        res.redirect('/student/proposal');
    }
};
exports.getEditProposalPage = async (req, res) => {
    try {
        const team = await Team.findOne({ students: req.session.user.profileId });
        const proposal = await Proposal.findOne({ team: team._id, status: 'Rejected' });
        const domains = await Domain.find({});
        res.render('student/edit-proposal', { 
            title: 'Edit Proposal', 
            user: req.session.user,
            proposal, 
            domains 
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Could not load the edit proposal page.');
        res.redirect('/student/proposal');
    }
};
exports.updateProposal = async (req, res) => {
    try {
        const team = await Team.findOne({ students: req.session.user.profileId });
        const { title, description, domain } = req.body;
        await Proposal.findOneAndUpdate({ team: team._id, status: 'Rejected' }, { title, description, domain, status: 'Pending Guide Approval', adminFeedback: '', guideFeedback: '' });
        req.flash('success_msg', 'Your proposal has been updated and resubmitted.');
        res.redirect('/student/proposal');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'An error occurred while updating your proposal.');
        res.redirect('/student/proposal');
    }
};

// --- BACKLOG & SPRINT PLANNING ---
exports.getBacklogPage = async (req, res) => {
    try {
        const team = await Team.findOne({ students: req.session.user.profileId });
        let backlogItems = [];
        if (team) {
            backlogItems = await BacklogItem.find({ team: team._id }).sort({ priority: 1, createdAt: -1 });
        }
        res.render('student/backlog', { 
            title: 'Project Backlog', 
            user: req.session.user,
            backlogItems, 
            team 
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Could not load backlog.');
        res.redirect('/student/dashboard');
    }
};
exports.createBacklogItem = async (req, res) => {
    try {
        const { description, priority, teamId } = req.body;
        const newBacklogItem = new BacklogItem({ description, priority, team: teamId });
        await newBacklogItem.save();
        req.flash('success_msg', 'Backlog item added!');
        res.redirect('/student/backlog');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Failed to add backlog item.');
        res.redirect('/student/backlog');
    }
};
exports.getSprintPlanningPage = async (req, res) => {
    try {
        const team = await Team.findOne({ students: req.session.user.profileId });
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        let activeSprint;
        const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });

        if (team && sprintSetting && sprintSetting.value === 'team') {
            activeSprint = await Sprint.findOne({ 
                team: team._id, 
                startDate: { $lte: today }, 
                endDate: { $gte: today } 
            });
        } else {
            activeSprint = await Sprint.findOne({ 
                startDate: { $lte: today }, 
                endDate: { $gte: today } 
            });
        }

        let backlogItems = [], sprintTasks = [];
        if (team) {
            backlogItems = await BacklogItem.find({ team: team._id, status: 'New' });
            if (activeSprint) {
                sprintTasks = await Task.find({ team: team._id, sprint: activeSprint._id });
            }
        }
        res.render('student/sprint-planning', { 
            title: 'Sprint Planning', 
            user: req.session.user,
            backlogItems, 
            sprintTasks, 
            activeSprint 
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Could not load sprint planning page.');
        res.redirect('/student/dashboard');
    }
};
exports.getPlanTaskPage = async (req, res) => {
    try {
        const backlogItem = await BacklogItem.findById(req.params.id);
        const team = await Team.findOne({ students: req.session.user.profileId });
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        let activeSprint;
        const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });

        if (team && sprintSetting && sprintSetting.value === 'team') {
            activeSprint = await Sprint.findOne({ 
                team: team._id, 
                startDate: { $lte: today }, 
                endDate: { $gte: today } 
            });
        } else {
            activeSprint = await Sprint.findOne({ 
                startDate: { $lte: today }, 
                endDate: { $gte: today } 
            });
        }

        if (!backlogItem || !team || !activeSprint) {
            req.flash('error_msg', 'Cannot plan task: a required item was not found.');
            return res.redirect('/student/sprint-planning');
        }
        res.render('student/plan-task', { 
            title: 'Plan Task', 
            user: req.session.user,
            backlogItem, 
            team, 
            activeSprint 
        });
    } catch (error) {
        console.error(error);
        res.status(500).send('Server Error');
    }
};

// --- DAILY LOG & PAST SPRINTS ---
exports.getDailyLogPage = async (req, res) => {
    try {
        const studentId = req.session.user.profileId;
        const team = await Team.findOne({ students: studentId });
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        let activeSprint;
        const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });

        if (team && sprintSetting && sprintSetting.value === 'team') {
            activeSprint = await Sprint.findOne({ 
                team: team._id, 
                startDate: { $lte: today }, 
                endDate: { $gte: today } 
            });
        } else {
            activeSprint = await Sprint.findOne({ 
                startDate: { $lte: today }, 
                endDate: { $gte: today } 
            });
        }

        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        let existingLog = null;
        if (activeSprint) {
            existingLog = await DailyLog.findOne({ 
                student: studentId, 
                sprint: activeSprint._id, 
                createdAt: { $gte: today, $lt: tomorrow } 
            });
        }
        res.render('student/daily-log', { 
            title: 'Daily Log', 
            user: req.session.user,
            activeSprint, 
            existingLog, 
            team 
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Could not load the daily log page.');
        res.redirect('/student/dashboard');
    }
};
exports.submitDailyLog = async (req, res) => {
    try {
        const { logContent, isBlocked, blockerDescription, sprintId, teamId } = req.body;
        const studentId = req.session.user.profileId;
        const newLog = new DailyLog({
            logContent,
            isBlocked: isBlocked === 'on',
            blockerDescription,
            sprint: sprintId,
            team: teamId,
            student: studentId
        });
        await newLog.save();
        req.flash('success_msg', 'Your daily log has been submitted.');
        res.redirect('/student/dashboard');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Something went wrong. Please try again.');
        res.redirect('/student/daily-log');
    }
};
exports.getPastSprints = async (req, res) => {
    try {
        const studentId = req.session.user.profileId;
        const team = await Team.findOne({ students: studentId });
        
        let pastSprints;
        pastSprints = await Sprint.find({ status: 'Completed' }).sort({ endDate: -1 });

        if (team) {
            await Promise.all(pastSprints.map(async (sprint) => {
                const tasks = await Task.find({ 
                    team: team._id,
                    $or: [{ sprint: sprint._id }, { originalSprint: sprint._id }]
                }).populate('sprint', 'name');
                sprint.tasks = tasks;
                
                if (tasks.length > 0) {
                    const totalStoryPoints = tasks.reduce((sum, task) => sum + (task.storyPoints || 0), 0);
                    let lastCompletionDate = new Date(sprint.endDate);
                    tasks.forEach(t => {
                        if (t.status === 'Done' && new Date(t.updatedAt) > lastCompletionDate) {
                            lastCompletionDate = new Date(t.updatedAt);
                        }
                    });
                    let remainingPoints = totalStoryPoints;
                    const labels = [], actualData = [];
                    for (let d = new Date(sprint.startDate); d <= lastCompletionDate; d.setDate(d.getDate() + 1)) {
                        labels.push(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
                        const pointsCompleted = tasks.filter(t => t.status === 'Done' && new Date(t.updatedAt).toDateString() === d.toDateString()).reduce((sum, task) => sum + (task.storyPoints || 0), 0);
                        remainingPoints -= pointsCompleted;
                        actualData.push(remainingPoints);
                    }
                    sprint.burndownChartData = {
                        labels: JSON.stringify(labels),
                        actualData: JSON.stringify(actualData)
                    };
                }
            }));
        }
        res.render('student/past-sprints', { 
            title: 'Past Sprints', 
            user: req.session.user,
            pastSprints 
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Could not load past sprints.');
        res.redirect('/student/dashboard');
    }
};
exports.moveTaskToCurrentSprint = async (req, res) => {
    try {
        const taskId = req.params.id;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const team = await Task.findById(taskId).select('team');

        let activeSprint;
        const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });

        if (team && sprintSetting && sprintSetting.value === 'team') {
            activeSprint = await Sprint.findOne({ 
                team: team.team,
                startDate: { $lte: today }, 
                endDate: { $gte: today } 
            });
        } else {
            activeSprint = await Sprint.findOne({ 
                startDate: { $lte: today }, 
                endDate: { $gte: today } 
            });
        }

        if (!activeSprint) {
            req.flash('error_msg', 'There is no active sprint to move this task to.');
            return res.redirect('back');
        }

        const taskToMove = await Task.findById(taskId);
        await Task.findByIdAndUpdate(taskId, {
            sprint: activeSprint._id,
            originalSprint: taskToMove.sprint,
            status: 'To-Do',
            isMoved: true
        });
        req.flash('success_msg', 'Delayed task has been moved to the current sprint.');
        res.redirect('/student/dashboard');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'An error occurred while moving the task.');
        res.redirect('/student/past-sprints');
    }
};

// --- SPRINT MANAGEMENT BY STUDENT ---
exports.getSprintsPage = async (req, res) => {
    try {
        const studentId = req.session.user.profileId;
        const team = await Team.findOne({ students: studentId });

        if (!team) {
            req.flash('error_msg', 'You must be part of a team to manage sprints.');
            return res.redirect('/student/dashboard');
        }

        let sprints = [];
        const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });

        if (sprintSetting && sprintSetting.value === 'team') {
            sprints = await Sprint.find({ team: team._id }).sort({ startDate: -1 });
        }

        res.render('student/sprints', {
            title: 'Manage Sprints',
            user: req.session.user,
            team,
            sprints,
            sprintSetting: sprintSetting || { value: 'global' }
        });
    } catch (error) {
        console.error("Error loading sprints page:", error);
        req.flash('error_msg', 'Could not load the sprints page.');
        res.redirect('/student/dashboard');
    }
};

exports.createSprint = async (req, res) => {
    try {
        const { name, startDate, endDate, capacity, teamId, goal } = req.body;

        if (!name || !startDate || !endDate || !capacity || !teamId || !goal) {
            req.flash('error_msg', 'Please fill in all fields.');
            return res.redirect('/student/sprints');
        }

        const newSprint = new Sprint({
            name,
            startDate,
            endDate,
            capacity: parseInt(capacity, 10),
            team: teamId,
            goal: goal,
            status: 'Pending'
        });

        await newSprint.save();

        req.flash('success_msg', 'New sprint created successfully!');
        res.redirect('/student/sprints');
    } catch (error) {
        console.error("Error creating sprint:", error);
        req.flash('error_msg', 'An error occurred while creating the sprint.');
        res.redirect('/student/sprints');
    }
};