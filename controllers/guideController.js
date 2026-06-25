// 1. All imports are consolidated here at the top
const Team = require('../models/Team');
const Sprint = require('../models/Sprint');
const Task = require('../models/Task');
const BacklogItem = require('../models/BacklogItem');
const Proposal = require('../models/Proposal');
const DailyLog = require('../models/DailyLog');
const Deliverable = require('../models/Deliverable');
const Setting = require('../models/Setting'); 
const { getTaskStatusInfo } = require('../helpers/taskHelper');

// --- DASHBOARD & TEAM VIEWS ---
exports.getDashboard = async (req, res) => {
    try {
        const guideId = req.session.user.profileId;
        const teams = await Team.find({ guide: guideId }).populate('guide');

        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const endOfToday = new Date();
        endOfToday.setHours(23, 59, 59, 999);

        const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });
        const allSprints = await Sprint.find({});
        const overallTotalPoints = allSprints.reduce((sum, sprint) => sum + (sprint.capacity || 0), 0);

        let anySprintIsActive = false;

        for (const team of teams) {
            let activeSprintForTeam;

            if (sprintSetting && sprintSetting.value === 'team') {
                activeSprintForTeam = await Sprint.findOne({
                    team: team._id,
                    startDate: { $lte: endOfToday },
                    endDate: { $gte: startOfToday },
                    status: { $in: ['Active', 'Pending'] }
                });
            } else {
                activeSprintForTeam = await Sprint.findOne({
                    team: { $exists: false },
                    startDate: { $lte: endOfToday },
                    endDate: { $gte: startOfToday },
                    status: { $in: ['Active', 'Pending'] }
                });
            }

            if (activeSprintForTeam) {
                anySprintIsActive = true;
                const tasks = await Task.find({ team: team._id, sprint: activeSprintForTeam._id });
                
                // --- THIS IS THE KEY CHANGE ---
                // Use the sprint's total capacity for the progress bar total
                team.sprintCapacity = activeSprintForTeam.capacity;
                team.completedStoryPoints = tasks.filter(task => task.status === 'Done').reduce((sum, task) => sum + (task.storyPoints || 0), 0);
            }

            const allCompletedTasks = await Task.find({ team: team._id, status: 'Done' });
            team.overallCompletedPoints = allCompletedTasks.reduce((sum, task) => sum + (task.storyPoints || 0), 0);
            team.overallTotalPoints = overallTotalPoints;
        }

        res.render('guide/dashboard', {
            title: 'Guide Dashboard',
            user: req.session.user,
            teams,
            anySprintIsActive: anySprintIsActive,
            sprintSetting: sprintSetting || { value: 'global' }
        });
        
    } catch (error) {
        console.error("Error in guide dashboard:", error);
        req.flash('error_msg', 'Could not load dashboard.');
        res.redirect('/login');
    }
};
// exports.getTeamDetailPage = async (req, res) => {
//     try {
//         const teamId = req.params.id;
//         const guideId = req.session.user.profileId;
//         const today = new Date();
//         today.setHours(0, 0, 0, 0);

//         const team = await Team.findOne({ _id: teamId, guide: guideId }).populate('guide students');
//         if (!team) {
//             req.flash('error_msg', 'Team not found or you are not authorized to view it.');
//             return res.redirect('/guide/dashboard');
//         }

//         let activeSprint;
//         const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });

//         if (sprintSetting && sprintSetting.value === 'team') {
//             activeSprint = await Sprint.findOne({
//                 team: team._id,
//                 startDate: { $lte: today },
//                 endDate: { $gte: today }
//             });
//         } else {
//             activeSprint = await Sprint.findOne({
//                 startDate: { $lte: today },
//                 endDate: { $gte: today }
//             });
//         }
        
//         let dailyLogs = [], deliverables = [];
//         if (activeSprint) {
//             const tasks = await Task.find({ team: team._id, sprint: activeSprint._id }).populate('assignedTo', 'name');
//             tasks.forEach(task => {
//                 task.realtimeStatus = getTaskStatusInfo(task, activeSprint);
//             });
//             team.tasks = tasks;
//             team.totalStoryPoints = tasks.reduce((sum, task) => sum + (task.storyPoints || 0), 0);
//             team.completedStoryPoints = tasks.filter(task => task.status === 'Done').reduce((sum, task) => sum + (task.storyPoints || 0), 0);
//             dailyLogs = await DailyLog.find({ team: team._id, sprint: activeSprint._id }).populate('student', 'name').sort({ createdAt: -1 });
//             deliverables = await Deliverable.find({ team: team._id }).populate('uploadedBy', 'name');
            
//             const sprintStartDate = new Date(activeSprint.startDate);
//             const sprintEndDate = new Date(activeSprint.endDate);
//             const labels = [], idealData = [], actualData = [];
//             let remainingPoints = team.totalStoryPoints;
//             const totalSprintDays = (sprintEndDate - sprintStartDate) / (1000 * 60 * 60 * 24) + 1;
//             const idealBurnPerDay = team.totalStoryPoints / (totalSprintDays > 0 ? totalSprintDays : 1);
//             for (let d = new Date(sprintStartDate); d <= sprintEndDate; d.setDate(d.getDate() + 1)) {
//                 if (d > new Date()) break;
//                 labels.push(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
//                 const daysPassed = (d - sprintStartDate) / (1000 * 60 * 60 * 24);
//                 idealData.push(Math.round(team.totalStoryPoints - (daysPassed * idealBurnPerDay)));
//                 const pointsCompletedOnThisDay = tasks.filter(task => task.status === 'Done' && new Date(task.updatedAt).toDateString() === d.toDateString()).reduce((sum, task) => sum + (task.storyPoints || 0), 0);
//                 remainingPoints -= pointsCompletedOnThisDay;
//                 actualData.push(remainingPoints);
//             }
//             team.burndownChartData = { labels: JSON.stringify(labels), actualData: JSON.stringify(actualData), idealData: JSON.stringify(idealData) };
//         }
//         res.render('guide/team-detail', { title: `Team: ${team.name}`, team, activeSprint, dailyLogs, deliverables });
//     } catch (error) {
//         console.error(error);
//         req.flash('error_msg', 'A server error occurred while loading team details.');
//         res.redirect('/guide/dashboard');
//     }
// };
exports.getTeamDetailPage = async (req, res) => {
    try {
        const teamId = req.params.id;
        const guideId = req.session.user.profileId;
        const team = await Team.findOne({ _id: teamId, guide: guideId }).populate('guide students');
        
        if (!team) {
            req.flash('error_msg', 'Team not found or you are not authorized to view it.');
            return res.redirect('/guide/dashboard');
        }

        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const endOfToday = new Date();
        endOfToday.setHours(23, 59, 59, 999);

        const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });
        let activeSprint;

        if (sprintSetting && sprintSetting.value === 'team') {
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

        let dailyLogs = [], deliverables = [];
        if (activeSprint) {
            const tasks = await Task.find({ team: team._id, sprint: activeSprint._id }).populate('assignedTo', 'name');
            
            // Calculate the realtimeStatus for each task
            tasks.forEach(task => {
                task.realtimeStatus = getTaskStatusInfo(task, activeSprint);
            });
            team.tasks = tasks;

            // Base all progress on the sprint's defined capacity
            team.sprintCapacity = activeSprint.capacity;
            team.completedStoryPoints = tasks.filter(task => task.status === 'Done').reduce((sum, task) => sum + (task.storyPoints || 0), 0);

            dailyLogs = await DailyLog.find({ team: team._id, sprint: activeSprint._id }).populate('student', 'name').sort({ createdAt: -1 });
            deliverables = await Deliverable.find({ team: team._id }).populate('uploadedBy', 'name').sort({ createdAt: -1 });
            
            // Burndown chart calculation
            const sprintStartDate = new Date(activeSprint.startDate);
            const sprintEndDate = new Date(activeSprint.endDate);
            const labels = [], idealData = [], actualData = [];
            
            let remainingPoints = activeSprint.capacity; 
            const totalSprintDays = (sprintEndDate - sprintStartDate) / (1000 * 60 * 60 * 24) + 1;
            const idealBurnPerDay = activeSprint.capacity / (totalSprintDays > 0 ? totalSprintDays : 1);

            for (let d = new Date(sprintStartDate); d <= sprintEndDate; d.setDate(d.getDate() + 1)) {
                if (d > new Date()) break;
                labels.push(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
                const daysPassed = (d - sprintStartDate) / (1000 * 60 * 60 * 24);
                idealData.push(Math.round(activeSprint.capacity - (daysPassed * idealBurnPerDay)));
                const pointsCompletedOnThisDay = tasks.filter(task => task.status === 'Done' && new Date(task.updatedAt).toDateString() === d.toDateString()).reduce((sum, task) => sum + (task.storyPoints || 0), 0);
                remainingPoints -= pointsCompletedOnThisDay;
                actualData.push(remainingPoints);
            }
            team.burndownChartData = { labels: JSON.stringify(labels), actualData: JSON.stringify(actualData), idealData: JSON.stringify(idealData) };
        }
        
        res.render('guide/team-detail', { 
            title: `Team: ${team.name}`, 
            user: req.session.user,
            team, 
            activeSprint, 
            dailyLogs, 
            deliverables,
            sprintSetting: sprintSetting || { value: 'global' }
        });
    } catch (error) {
        console.error("Error loading team details:", error);
        req.flash('error_msg', 'A server error occurred while loading team details.');
        res.redirect('/guide/dashboard');
    }
};
// --- PROPOSAL & LOG MANAGEMENT ---
exports.getTeamBacklog = async (req, res) => {
    try {
        const team = await Team.findOne({ _id: req.params.id, guide: req.session.user.profileId });
        if (!team) {
            req.flash('error_msg', 'Team not found or you are not assigned to it.');
            return res.redirect('/guide/dashboard');
        }
        const backlogItems = await BacklogItem.find({ team: team._id });
        res.render('guide/view-backlog', { title: `Backlog: ${team.name}`, team, backlogItems });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Could not load team backlog.');
        res.redirect('/guide/dashboard');
    }
};
exports.getProposalsPage = async (req, res) => {
    try {
        const teams = await Team.find({ guide: req.session.user.profileId });
        const teamIds = teams.map(t => t._id);
        const proposals = await Proposal.find({ team: { $in: teamIds }, status: 'Pending Guide Approval' }).populate('team domain');
        res.render('guide/proposals', { title: 'Review Proposals', proposals });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Could not load proposals.');
        res.redirect('/guide/dashboard');
    }
};
exports.approveProposal = async (req, res) => {
    try {
        const { feedback } = req.body;
        await Proposal.findByIdAndUpdate(req.params.id, { status: 'Pending Admin Confirmation', guideFeedback: feedback });
        req.flash('success_msg', 'Proposal approved and sent to admin for final confirmation.');
        res.redirect('/guide/proposals');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Failed to approve proposal.');
        res.redirect('/guide/proposals');
    }
};
exports.rejectProposal = async (req, res) => {
    try {
        const { feedback } = req.body;
        if (!feedback) {
            req.flash('error_msg', 'Feedback is required to reject a proposal.');
            return res.redirect('/guide/proposals');
        }
        await Proposal.findByIdAndUpdate(req.params.id, { status: 'Rejected', guideFeedback: feedback });
        req.flash('success_msg', 'Proposal has been rejected.');
        res.redirect('/guide/proposals');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Something went wrong.');
        res.redirect('/guide/proposals');
    }
};
exports.addLogFeedback = async (req, res) => {
    try {
        const { feedback } = req.body;
        await DailyLog.findByIdAndUpdate(req.params.id, { guideFeedback: feedback });
        req.flash('success_msg', 'Feedback added to the daily log.');
        res.redirect('back');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Failed to add feedback.');
        res.redirect('back');
    }
};