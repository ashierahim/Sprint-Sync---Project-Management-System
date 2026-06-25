// 1. All imports are consolidated here at the top
const Login = require('../models/Login');
const Student = require('../models/Student');
const Guide = require('../models/Guide');
const Admin = require('../models/Admin');
const Team = require('../models/Team');
const Sprint = require('../models/Sprint');
const Task = require('../models/Task');
const BacklogItem = require('../models/BacklogItem');
const Proposal = require('../models/Proposal');
const DailyLog = require('../models/DailyLog');
const Deliverable = require('../models/Deliverable');
const Domain = require('../models/Domain');
const Setting = require('../models/Setting'); 
const { getTaskStatusInfo } = require('../helpers/taskHelper');
const moment = require('moment');

// --- USER MANAGEMENT & MAIN DASHBOARD ---
exports.getDashboard = async (req, res) => {
    try {
        const pendingUsers = await Login.find({ status: 'pending' }).populate('profileId');
        const totalTeams = await Team.countDocuments();
        const activeSprints = await Sprint.countDocuments({ status: 'Active' });
        const adminProfile = await Admin.findById(req.session.user.profileId);
        
        // --- ADD THIS LINE ---
        const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });

        res.render('admin/dashboard', {
            title: 'Admin Dashboard',
            user: req.session.user,
            pendingUsers,
            totalTeams,
            activeSprints,
            adminName: adminProfile ? adminProfile.name : 'Admin',
            sprintSetting: sprintSetting || { value: 'global' } // <-- ADD THIS
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Failed to load dashboard.');
        res.redirect('/');
    }
};
exports.approveUser = async (req, res) => {
    try {
        await Login.findByIdAndUpdate(req.params.id, { status: 'approved' });
        req.flash('success_msg', 'User has been approved successfully.');
        res.redirect('/admin/dashboard');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Something went wrong while approving user.');
        res.redirect('/admin/dashboard');
    }
};
exports.rejectUser = async (req, res) => {
    try {
        await Login.findByIdAndUpdate(req.params.id, { status: 'rejected' });
        req.flash('success_msg', 'User has been rejected.');
        res.redirect('/admin/dashboard');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Something went wrong while rejecting user.');
        res.redirect('/admin/dashboard');
    }
};

// --- TEAM MANAGEMENT ---
exports.getCreateTeamPage = async (req, res) => {
    try {
        // 1. Find all student IDs that are already in a team
        const assignedStudents = await Team.find({}).select('students');
        const assignedStudentIds = assignedStudents.flatMap(team => team.students);

        // 2. Find all students whose ID is NOT IN the assigned list
        const availableStudents = await Student.find({ _id: { $nin: assignedStudentIds } });
        
        const guides = await Guide.find({});
        const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });

        res.render('admin/create-team', { 
            title: 'Create Team',
            user: req.session.user,
            students: availableStudents, // <-- Pass the filtered list
            guides,
            sprintSetting: sprintSetting || { value: 'global' }
        });
    } catch (error) {
        console.error("Error loading create team page:", error);
        req.flash('error_msg', 'Failed to load the create team page.');
        res.redirect('/admin/dashboard');
    }
};
exports.postCreateTeam = async (req, res) => {
    try {
        const { name, students, guide } = req.body;

        if (!name || !students || !guide) {
            req.flash('error_msg', 'Please fill out all fields.');
            return res.redirect('/admin/teams/new');
        }
        const studentArray = Array.isArray(students) ? students : [students];

        // --- ADD THIS VALIDATION BLOCK ---
        // Check if any of the selected students are already in another team
        const existingTeamAssignment = await Team.findOne({ students: { $in: studentArray } });
        if (existingTeamAssignment) {
            req.flash('error_msg', 'One or more selected students are already assigned to another team.');
            return res.redirect('/admin/teams/new');
        }
        // --- END OF VALIDATION ---

        const existingTeamName = await Team.findOne({ name: name });
        if (existingTeamName) {
            req.flash('error_msg', 'A team with this name already exists.');
            return res.redirect('/admin/teams/new');
        }

        const newTeam = new Team({ name, students: studentArray, guide });
        await newTeam.save();
        
        req.flash('success_msg', 'Team created successfully!');
        res.redirect('/admin/teams');

    } catch (error) {
        console.error("Error creating team:", error);
        req.flash('error_msg', 'An error occurred while creating the team.');
        res.redirect('/admin/teams/new');
    }
};
exports.getTeamsListPage = async (req, res) => {
    try {
        const teams = await Team.find({}).populate('guide', 'name');
        const allSprints = await Sprint.find({});
        const overallTotalPoints = allSprints.reduce((sum, sprint) => sum + (sprint.capacity || 0), 0);

        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const endOfToday = new Date();
        endOfToday.setHours(23, 59, 59, 999);

        const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });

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
                const tasks = await Task.find({ team: team._id, sprint: activeSprintForTeam._id });
                // Use the sprint's total capacity for the progress bar total
                team.sprintCapacity = activeSprintForTeam.capacity;
                team.completedStoryPoints = tasks.filter(task => task.status === 'Done').reduce((sum, task) => sum + (task.storyPoints || 0), 0);
            }

            const allCompletedTasks = await Task.find({ team: team._id, status: 'Done' });
            team.overallCompletedPoints = allCompletedTasks.reduce((sum, task) => sum + (task.storyPoints || 0), 0);
            team.overallTotalPoints = overallTotalPoints;
        }

        res.render('admin/teams-list', { 
            title: 'All Teams', 
            user: req.session.user,
            teams,
            sprintSetting: sprintSetting || { value: 'global' } 
        });

    } catch (error) {
        console.error("Error loading teams list:", error);
        req.flash('error_msg', 'Failed to load teams list.');
        res.redirect('/admin/dashboard');
    }
};
exports.getTeamDetailPage = async (req, res) => {
    try {
        const teamId = req.params.id;
        const team = await Team.findById(teamId).populate('guide students');
        if (!team) {
            req.flash('error_msg', 'Team not found.');
            return res.redirect(`/${req.session.user.role}/dashboard`);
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
            tasks.forEach(task => {
                task.realtimeStatus = getTaskStatusInfo(task, activeSprint);
            });
            team.tasks = tasks;

            // --- KEY CHANGE ---
            // Base all progress on the sprint's defined capacity
            team.sprintCapacity = activeSprint.capacity;
            team.completedStoryPoints = tasks.filter(task => task.status === 'Done').reduce((sum, task) => sum + (task.storyPoints || 0), 0);

            dailyLogs = await DailyLog.find({ team: team._id, sprint: activeSprint._id }).populate('student', 'name').sort({ createdAt: -1 });
            deliverables = await Deliverable.find({ team: team._id }).populate('uploadedBy', 'name').sort({ createdAt: -1 });
            
            // --- BURNDOWN CHART CORRECTION ---
            const sprintStartDate = new Date(activeSprint.startDate);
            const sprintEndDate = new Date(activeSprint.endDate);
            const labels = [], idealData = [], actualData = [];
            
            // Start the chart from the sprint's full capacity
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
        
        res.render('admin/team-detail', { 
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
        res.redirect(`/${req.session.user.role}/dashboard`);
    }
};
exports.getEditTeamPage = async (req, res) => {
    try {
        const team = await Team.findById(req.params.id);
        const allStudents = await Student.find({});
        const allGuides = await Guide.find({});
const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });
        res.render('admin/edit-team', { title: 'Edit Team', team,user: req.session.user, allStudents, allGuides,
            sprintSetting: sprintSetting || { value: 'global' } });
    } catch (error) {
        req.flash('error_msg', 'Failed to load the edit page.');
        res.redirect('/admin/teams');
    }
};
exports.updateTeam = async (req, res) => {
    try {
        await Team.findByIdAndUpdate(req.params.id, req.body);
        req.flash('success_msg', 'Team updated successfully!');
        res.redirect('/admin/teams');
    } catch (error) {
        req.flash('error_msg', 'Failed to update team.');
        res.redirect('/admin/teams');
    }
};
exports.deleteTeam = async (req, res) => {
    try {
        await Team.findByIdAndDelete(req.params.id);
        req.flash('success_msg', 'Team deleted successfully.');
        res.redirect('/admin/teams');
    } catch (error) {
        req.flash('error_msg', 'Failed to delete team.');
        res.redirect('/admin/teams');
    }
};

// --- PROPOSAL & BACKLOG MANAGEMENT ---
exports.getProposalsPage = async (req, res) => {
    try {
        const proposals = await Proposal.find({ status: 'Pending Admin Confirmation' }).populate({ path: 'team', populate: { path: 'guide' } }).populate('domain');
        const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });

        res.render('admin/proposals', {
            title: 'Review Proposals',
            user: req.session.user, // <-- Add this line
            sprintSetting: sprintSetting || { value: 'global' },
            proposals
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Could not load proposals.');
        res.redirect('/admin/dashboard');
    }
};
exports.approveProposal = async (req, res) => {
    try {
        const { feedback } = req.body;
        await Proposal.findByIdAndUpdate(req.params.id, { status: 'Approved', adminFeedback: feedback });
        req.flash('success_msg', 'Proposal approved successfully.');
        res.redirect('/admin/proposals');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Failed to approve proposal.');
        res.redirect('/admin/proposals');
    }
};
exports.rejectProposal = async (req, res) => {
    try {
        const { feedback } = req.body;
        if (!feedback) {
            req.flash('error_msg', 'Feedback is required to reject a proposal.');
            return res.redirect('/admin/proposals');
        }
        await Proposal.findByIdAndUpdate(req.params.id, { status: 'Rejected', adminFeedback: feedback });
        req.flash('success_msg', 'Proposal rejected successfully.');
        res.redirect('/admin/proposals');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Failed to reject proposal.');
        res.redirect('/admin/proposals');
    }
};
exports.getTeamBacklog = async (req, res) => {
    try {
        const team = await Team.findById(req.params.id);
        if (!team) {
            req.flash('error_msg', 'Team not found.');
            return res.redirect('/admin/teams');
        }
        const backlogItems = await BacklogItem.find({ team: team._id });
        res.render('admin/view-backlog', { title: `Backlog: ${team.name}`, team, backlogItems });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Could not load team backlog.');
        res.redirect('/admin/teams');
    }
};

// --- ANALYTICS & REPORTS ---
exports.getAnalyticsPage = async (req, res) => {
    try {
        const teams = await Team.find({});
        const sprints = await Sprint.find({}).sort({ startDate: 1 });
        
        // Calculate overall progress for each team (for the separate progress card)
        const overallTotalPoints = sprints.reduce((sum, sprint) => sum + (sprint.capacity || 0), 0);
        for (const team of teams) {
            const allCompletedTasks = await Task.find({ team: team._id, status: 'Done' });
            team.overallCompletedPoints = allCompletedTasks.reduce((sum, task) => sum + (task.storyPoints || 0), 0);
            team.overallTotalPoints = overallTotalPoints;
        }

        let overallBurndownData = null;
        if (sprints.length > 0) {
            const projectStartDate = new Date(sprints[0].startDate);
            const today = new Date();
            const labels = [];
            for (let d = new Date(projectStartDate); d <= today; d.setDate(d.getDate() + 1)) {
                labels.push(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
            }
            
            // --- REVERT TO INDIVIDUAL TEAM CALCULATION ---
            const datasets = await Promise.all(teams.map(async (team) => {
                const tasks = await Task.find({ team: team._id });
                const totalPoints = tasks.reduce((sum, task) => sum + (task.storyPoints || 0), 0);
                let remainingPoints = totalPoints;
                const dailyData = [];
                for (let d = new Date(projectStartDate); d <= today; d.setDate(d.getDate() + 1)) {
                    const pointsCompleted = tasks.filter(task => task.status === 'Done' && new Date(task.updatedAt).toDateString() === d.toDateString()).reduce((sum, task) => sum + (task.storyPoints || 0), 0);
                    remainingPoints -= pointsCompleted;
                    dailyData.push(remainingPoints);
                }
                return { label: team.name, data: dailyData, fill: false };
            }));
            
            overallBurndownData = { 
                labels: JSON.stringify(labels), 
                datasets: JSON.stringify(datasets) 
            };
        }

        const completedSprints = sprints.filter(s => s.status === 'Completed');
        const velocityData = {
            labels: completedSprints.map(s => s.name),
            datasets: teams.map(team => ({ /* ... velocity data ... */ }))
        };
        
        const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });
        res.render('admin/analytics', { 
            title: 'Project Analytics',
            user: req.session.user,
            teams,
            velocityData: JSON.stringify(velocityData),
            overallBurndownData,
            sprintSetting: sprintSetting || { value: 'global' }
        });
    } catch (error) {
        console.error("Error loading analytics page:", error);
        req.flash('error_msg', 'Could not load analytics page.');
        res.redirect('/admin/dashboard');
    }
};
exports.getEvaluationReport = async (req, res) => {
    try {
        const team = await Team.findById(req.params.id).populate('guide students');
        if (!team) {
            req.flash('error_msg', 'Team not found.');
            return res.redirect('/admin/teams');
        }
        const proposal = await Proposal.findOne({ team: team._id }).populate('domain');
        const tasks = await Task.find({ team: team._id }).sort({ createdAt: 1 });
        const completedTasks = tasks.filter(t => t.status === 'Done');
        const totalPointsCompleted = completedTasks.reduce((sum, task) => sum + (task.storyPoints || 0), 0);
        res.render('admin/report', { title: `Report: ${team.name}`, team, proposal, tasks, completedTasks, totalPointsCompleted, moment });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Could not generate report.');
        res.redirect('/admin/teams');
    }
};

// --- SETTINGS ---
exports.getSettingsPage = async (req, res) => {
    try {
        const sprintSetting = await Setting.findOne({ key: 'sprintCreation' });
        
        res.render('admin/settings', {
            title: 'Settings',
            user: req.session.user, // <-- Add this line
            sprintSetting: sprintSetting || { value: 'global' }
        });
    } catch (error) {
        console.error("Error loading settings page:", error);
        req.flash('error_msg', 'Could not load settings page.');
        res.redirect('/admin/dashboard');
    }
};

exports.updateSetting = async (req, res) => {
    try {
        const { key, value } = req.body;
        await Setting.findOneAndUpdate({ key: key }, { value: value }, { upsert: true });
        req.flash('success_msg', 'Setting updated successfully.');
        res.redirect('/admin/settings');
    } catch (error) {
        console.error("Error updating setting:", error);
        req.flash('error_msg', 'An error occurred while saving the setting.');
        res.redirect('/admin/settings');
    }
};