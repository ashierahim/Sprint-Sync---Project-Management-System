// Import required packages
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const flash = require('connect-flash');
require('dotenv').config();

// Import Routes
const cron = require('node-cron');
const Sprint = require('./models/Sprint');
const Team = require('./models/Team');
const Task = require('./models/Task');

const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const studentRoutes = require('./routes/studentRoutes');
const guideRoutes = require('./routes/guideRoutes');
const sprintRoutes = require('./routes/sprintRoutes');
const domainRoutes = require('./routes/domainRoutes');

const deliverableRoutes = require('./routes/deliverableRoutes');

// Initialize the Express app
const app = express();
const PORT = process.env.PORT || 8080;
const HOST = '0.0.0.0'; 

// Database Connection
mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('MongoDB connected successfully.'))
    .catch((err) => console.error('MongoDB connection error:', err));

// View Engine Setup
app.set('view engine', 'ejs');

// --- MIDDLEWARE SETUP (Order is important) ---

// 1. Body parser middleware to handle form data
app.use(express.urlencoded({ extended: true }));



// 2. Session Configuration (Only one instance)
app.use(session({
    secret: 'a_long_random_secret_key_for_your_project', // It's good practice to change this
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
        mongoUrl: process.env.MONGODB_URI
    })
}));

// 3. Flash Middleware (must be after session)
app.use(flash());


// 4. Global Variables Middleware (makes flash messages available in all views)
app.use((req, res, next) => {
    res.locals.success_msg = req.flash('success_msg');
    res.locals.error_msg = req.flash('error_msg');
    next();
});

// --- ROUTES ---
// app.js
app.get('/', (req, res) => {
    if (req.session.isLoggedIn) {
        // If logged in, redirect to the correct dashboard
        if (req.session.user.role === 'admin') {
            return res.redirect('/admin/dashboard');
        } else if (req.session.user.role === 'student') {
            return res.redirect('/student/dashboard');
        } else if (req.session.user.role === 'guide') {
            return res.redirect('/guide/dashboard');
        }
    } else {
        // If not logged in, show the login page
        res.render('login');
    }
});

app.use('/', authRoutes);
app.use('/admin', adminRoutes);
app.use('/student', studentRoutes);
app.use('/guide', guideRoutes);
app.use('/admin/sprints', sprintRoutes); // This can also be moved into adminRoutes for better organization
app.use('/admin/domains', domainRoutes);
app.use('/deliverables', deliverableRoutes);



// --- SCHEDULED TASKS ---
// --- SCHEDULED JOB to automatically complete sprints ---
// This runs every day at 1 minute past midnight ('1 0 * * *')
cron.schedule('1 0 * * *', async () => {
    console.log('Running daily check for completed sprints...');
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Find sprints that ended yesterday and are still 'Active'
        const sprintsToComplete = await Sprint.find({ 
            endDate: { $lt: today },
            status: 'Active' 
        });

        for (const sprint of sprintsToComplete) {
            const allTeams = await Team.find({});
            for (const team of allTeams) {
                const tasks = await Task.find({ team: team._id, sprint: sprint._id, status: 'Done' });
                const completedPoints = tasks.reduce((sum, task) => sum + (task.storyPoints || 0), 0);
                
                team.velocityHistory.push({
                    sprintName: sprint.name,
                    completedPoints: completedPoints
                });
                await team.save();
            }
            sprint.status = 'Completed';
            await sprint.save();
            console.log(`Sprint "${sprint.name}" was automatically completed.`);
        }
    } catch (error) {
        console.error('Error during automatic sprint completion:', error);
    }
});

// Start the server
app.listen(PORT, () => {
    // console.log(`Server is running on http://localhost:${PORT}`);

     console.log(`Server is running on http://117.239.73.130:${PORT}`);
});