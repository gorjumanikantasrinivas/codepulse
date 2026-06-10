/* ═══════════════════════════════════════════════════════════
   LEETCODE PRO ANALYZER — Main Application Logic
   ═══════════════════════════════════════════════════════════
   Features:
   - CSV parsing with smart column detection
   - Dashboard stats with animated counters
   - Chart.js pie & bar charts
   - Topic-wise analysis & weakest topics
   - Personalized recommendations engine
   - 7-Day practice plan generator
   - Achievement / badge system
   - Daily streak simulation
   - Search, filter, sort for problems
   - LocalStorage persistence
   - Toast notifications & loading states
   ═══════════════════════════════════════════════════════════ */

(function () {
    'use strict';

    // ─── State ──────────────────────────────────────────────
    let problems = [];           // Parsed problem data
    let filteredProblems = [];   // After search/filter/sort
    let difficultyChart = null;  // Chart.js instance
    let topicChart = null;       // Chart.js instance
    const STORAGE_KEY = 'codepulse_data';

    // ─── DOM References ─────────────────────────────────────
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    const DOM = {
        // Sections
        emptyState: $('#emptyState'),
        dashboardSection: $('#dashboardSection'),
        analyticsSection: $('#analyticsSection'),
        problemsSection: $('#problemsSection'),
        practiceSection: $('#practiceSection'),
        achievementsSection: $('#achievementsSection'),

        // Nav
        sidebarNav: $('#sidebarNav'),
        sidebar: $('#sidebar'),
        mobileMenuBtn: $('#mobileMenuBtn'),
        mobileOverlay: $('#mobileOverlay'),
        pageTitle: $('#pageTitle'),
        pageSubtitle: $('#pageSubtitle'),

        // Stats
        totalSolved: $('#totalSolved'),
        easySolved: $('#easySolved'),
        mediumSolved: $('#mediumSolved'),
        hardSolved: $('#hardSolved'),
        totalProgress: $('#totalProgress'),
        easyProgress: $('#easyProgress'),
        mediumProgress: $('#mediumProgress'),
        hardProgress: $('#hardProgress'),
        totalPercentage: $('#totalPercentage'),
        easyPercentage: $('#easyPercentage'),
        mediumPercentage: $('#mediumPercentage'),
        hardPercentage: $('#hardPercentage'),

        // Charts
        difficultyChartCanvas: $('#difficultyChart'),
        topicChartCanvas: $('#topicChart'),

        // Analytics
        topicsList: $('#topicsList'),
        weakestTopics: $('#weakestTopics'),
        recommendations: $('#recommendations'),

        // Problems
        searchInput: $('#searchInput'),
        difficultyFilter: $('#difficultyFilter'),
        topicFilter: $('#topicFilter'),
        sortBy: $('#sortBy'),
        filteredCount: $('#filteredCount'),
        totalCount: $('#totalCount'),
        problemsTableContainer: $('#problemsTableContainer'),

        // Practice Plan
        practicePlan: $('#practicePlan'),

        // Achievements
        badgesGrid: $('#badgesGrid'),
        unlockedCount: $('#unlockedCount'),
        totalBadges: $('#totalBadges'),

        // Upload
        uploadBtn: $('#uploadBtn'),
        emptyUploadBtn: $('#emptyUploadBtn'),
        uploadModal: $('#uploadModal'),
        closeModal: $('#closeModal'),
        dropZone: $('#dropZone'),
        fileInput: $('#fileInput'),
        uploadProgress: $('#uploadProgress'),
        uploadProgressBar: $('#uploadProgressBar'),
        uploadStatus: $('#uploadStatus'),

        // Misc
        streakCount: $('#streakCount'),
        toastContainer: $('#toastContainer'),
        loadingOverlay: $('#loadingOverlay'),
    };

    // ─── Page Titles ────────────────────────────────────────
    const PAGE_META = {
        dashboard: { title: 'Dashboard', subtitle: 'Track. Analyze. Improve.' },
        analytics: { title: 'Analytics', subtitle: 'Deep dive into your progress' },
        problems: { title: 'Problems', subtitle: 'Browse and filter your solved problems' },
        practice: { title: 'Practice Plan', subtitle: 'Your personalized 7-day schedule' },
        achievements: { title: 'Achievements', subtitle: 'Unlock badges as you progress' },
    };

    // ─── Achievement Definitions ────────────────────────────
    const BADGES = [
        { id: 'first_steps', icon: '🚀', name: 'First Steps', desc: 'Upload your first CSV', check: (d) => d.total > 0 },
        { id: 'half_century', icon: '⭐', name: 'Half Century', desc: 'Solve 50+ problems', check: (d) => d.total >= 50 },
        { id: 'century_club', icon: '💯', name: 'Century Club', desc: 'Solve 100+ problems', check: (d) => d.total >= 100 },
        { id: 'easy_peasy', icon: '🟢', name: 'Easy Peasy', desc: 'Solve 25+ Easy problems', check: (d) => d.easy >= 25 },
        { id: 'medium_rare', icon: '🟡', name: 'Medium Rare', desc: 'Solve 30+ Medium problems', check: (d) => d.medium >= 30 },
        { id: 'hard_core', icon: '🔴', name: 'Hard Core', desc: 'Solve 10+ Hard problems', check: (d) => d.hard >= 10 },
        { id: 'well_rounded', icon: '🌐', name: 'Well Rounded', desc: 'Solve in 5+ different topics', check: (d) => d.topicCount >= 5 },
        { id: 'topic_explorer', icon: '🗺️', name: 'Topic Explorer', desc: 'Solve in 8+ different topics', check: (d) => d.topicCount >= 8 },
        { id: 'streak_starter', icon: '🔥', name: 'Streak Starter', desc: 'Reach a 3-day streak', check: (d) => d.streak >= 3 },
        { id: 'streak_master', icon: '🏆', name: 'Streak Master', desc: 'Reach a 7-day streak', check: (d) => d.streak >= 7 },
        { id: 'data_driven', icon: '📈', name: 'Data Driven', desc: 'Upload 100+ problems', check: (d) => d.total >= 100 },
        { id: 'dp_ninja', icon: '🥷', name: 'DP Ninja', desc: 'Solve 10+ DP problems', check: (d) => (d.topicCounts['Dynamic Programming'] || 0) >= 10 },
    ];

    // ─── Topic Icon Map ─────────────────────────────────────
    const TOPIC_ICONS = {
        'Arrays': '📦', 'Strings': '🔤', 'Linked List': '🔗',
        'Trees': '🌳', 'Graph': '🕸️', 'Dynamic Programming': '🧩',
        'Binary Search': '🔍', 'Stack': '📚', 'Heap': '⛰️',
        'Backtracking': '🔄', 'Greedy': '💰', 'Trie': '🌲',
        'Math': '🔢', 'Bit Manipulation': '⚙️', 'Sorting': '📊',
        'Hash Table': '🗃️', 'Two Pointers': '👆', 'Sliding Window': '🪟',
        'Union Find': '🤝', 'Design': '🏗️', 'Recursion': '🔁',
    };

    // ═══════════════════════════════════════════════════════
    //  INITIALIZATION
    // ═══════════════════════════════════════════════════════

    function init() {
        bindEvents();
        loadFromStorage();

        if (problems.length > 0) {
            showDashboard();
        } else {
            showEmptyState();
        }
    }

    // ═══════════════════════════════════════════════════════
    //  EVENT BINDINGS
    // ═══════════════════════════════════════════════════════

    function bindEvents() {
        // Upload modal triggers
        DOM.uploadBtn.addEventListener('click', openModal);
        DOM.emptyUploadBtn.addEventListener('click', openModal);
        DOM.closeModal.addEventListener('click', closeModal);
        DOM.uploadModal.addEventListener('click', (e) => {
            if (e.target === DOM.uploadModal) closeModal();
        });

        // File input
        DOM.dropZone.addEventListener('click', () => DOM.fileInput.click());
        DOM.fileInput.addEventListener('change', handleFileSelect);

        // Drag & drop
        DOM.dropZone.addEventListener('dragover', (e) => { e.preventDefault(); DOM.dropZone.classList.add('drag-over'); });
        DOM.dropZone.addEventListener('dragleave', () => DOM.dropZone.classList.remove('drag-over'));
        DOM.dropZone.addEventListener('drop', handleFileDrop);

        // Navigation
        DOM.sidebarNav.addEventListener('click', handleNavClick);

        // Mobile sidebar
        DOM.mobileMenuBtn.addEventListener('click', toggleMobileSidebar);
        DOM.mobileOverlay.addEventListener('click', closeMobileSidebar);

        // Problem filters
        DOM.searchInput.addEventListener('input', debounce(applyFilters, 250));
        DOM.difficultyFilter.addEventListener('change', applyFilters);
        DOM.topicFilter.addEventListener('change', applyFilters);
        DOM.sortBy.addEventListener('change', applyFilters);

        // Keyboard: Escape closes modal
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeModal();
        });
    }

    // ═══════════════════════════════════════════════════════
    //  NAVIGATION
    // ═══════════════════════════════════════════════════════

    function handleNavClick(e) {
        const navItem = e.target.closest('.nav-item');
        if (!navItem) return;
        e.preventDefault();

        const section = navItem.dataset.section;
        navigateTo(section);
        closeMobileSidebar();
    }

    function navigateTo(section) {
        // Update active nav item
        $$('.nav-item').forEach(item => item.classList.remove('active'));
        const activeNav = $(`.nav-item[data-section="${section}"]`);
        if (activeNav) activeNav.classList.add('active');

        // Update page title
        const meta = PAGE_META[section];
        if (meta) {
            DOM.pageTitle.textContent = meta.title;
            DOM.pageSubtitle.textContent = meta.subtitle;
        }

        // Hide all sections, show selected
        const sections = {
            dashboard: DOM.dashboardSection,
            analytics: DOM.analyticsSection,
            problems: DOM.problemsSection,
            practice: DOM.practiceSection,
            achievements: DOM.achievementsSection,
        };

        Object.values(sections).forEach(sec => sec.classList.add('hidden'));
        DOM.emptyState.classList.add('hidden');

        if (problems.length === 0) {
            DOM.emptyState.classList.remove('hidden');
            return;
        }

        if (sections[section]) {
            sections[section].classList.remove('hidden');
        }
    }

    // Mobile sidebar toggling
    function toggleMobileSidebar() {
        DOM.sidebar.classList.toggle('open');
        DOM.mobileOverlay.classList.toggle('active');
    }

    function closeMobileSidebar() {
        DOM.sidebar.classList.remove('open');
        DOM.mobileOverlay.classList.remove('active');
    }

    // ═══════════════════════════════════════════════════════
    //  MODAL
    // ═══════════════════════════════════════════════════════

    function openModal() {
        DOM.uploadModal.classList.add('active');
        DOM.uploadProgress.classList.add('hidden');
        DOM.fileInput.value = '';
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        DOM.uploadModal.classList.remove('active');
        document.body.style.overflow = '';
    }

    // ═══════════════════════════════════════════════════════
    //  FILE HANDLING & CSV PARSING
    // ═══════════════════════════════════════════════════════

    function handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) processFile(file);
    }

    function handleFileDrop(e) {
        e.preventDefault();
        DOM.dropZone.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file && file.name.endsWith('.csv')) {
            processFile(file);
        } else {
            showToast('error', 'Invalid File', 'Please upload a .csv file');
        }
    }

    function processFile(file) {
        // Show progress
        DOM.uploadProgress.classList.remove('hidden');
        DOM.uploadProgressBar.style.width = '10%';
        DOM.uploadStatus.textContent = 'Reading file...';

        const reader = new FileReader();
        reader.onload = (e) => {
            DOM.uploadProgressBar.style.width = '40%';
            DOM.uploadStatus.textContent = 'Parsing data...';

            setTimeout(() => {
                try {
                    const parsed = parseCSV(e.target.result);
                    DOM.uploadProgressBar.style.width = '70%';
                    DOM.uploadStatus.textContent = 'Analyzing...';

                    setTimeout(() => {
                        problems = parsed;
                        saveToStorage();

                        DOM.uploadProgressBar.style.width = '100%';
                        DOM.uploadStatus.textContent = 'Complete!';

                        setTimeout(() => {
                            closeModal();
                            showDashboard();
                            showToast('success', 'Data Loaded!', `Successfully imported ${problems.length} problems`);
                        }, 400);
                    }, 300);
                } catch (err) {
                    showToast('error', 'Parse Error', err.message);
                    DOM.uploadProgress.classList.add('hidden');
                }
            }, 200);
        };

        reader.onerror = () => {
            showToast('error', 'File Error', 'Could not read the file');
            DOM.uploadProgress.classList.add('hidden');
        };

        reader.readAsText(file);
    }

    /**
     * Parse CSV text into an array of problem objects.
     * Uses smart column detection to handle various header names.
     */
    function parseCSV(text) {
        const lines = text.trim().split('\n').map(l => l.trim()).filter(l => l.length > 0);
        if (lines.length < 2) throw new Error('CSV must have a header row and at least one data row');

        const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/['"]/g, ''));

        // Smart column detection — map common header names to our schema
        const colMap = {
            title: findColumn(headers, ['title', 'name', 'problem', 'question', 'problem name', 'problem_name']),
            difficulty: findColumn(headers, ['difficulty', 'level', 'diff']),
            topic: findColumn(headers, ['topic', 'category', 'tag', 'tags', 'type', 'subject']),
            status: findColumn(headers, ['status', 'state', 'solved', 'completion']),
            date: findColumn(headers, ['date', 'date_solved', 'solved_date', 'completed', 'date_completed', 'timestamp']),
        };

        if (colMap.title === -1) throw new Error('Could not find a "title" or "name" column');
        if (colMap.difficulty === -1) throw new Error('Could not find a "difficulty" column');

        const result = [];
        for (let i = 1; i < lines.length; i++) {
            const cols = parseCSVLine(lines[i]);
            if (cols.length < 2) continue;

            const title = cols[colMap.title]?.trim() || '';
            const difficulty = normalizeDifficulty(cols[colMap.difficulty]?.trim() || 'Medium');
            const topic = cols[colMap.topic]?.trim() || 'Uncategorized';
            const status = normalizeStatus(cols[colMap.status]?.trim() || 'Solved');
            const date = cols[colMap.date]?.trim() || '';

            if (title) {
                result.push({ title, difficulty, topic, status, date });
            }
        }

        if (result.length === 0) throw new Error('No valid data rows found');
        return result;
    }

    /** Parse a single CSV line, handling quoted fields */
    function parseCSVLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
                inQuotes = !inQuotes;
            } else if (ch === ',' && !inQuotes) {
                result.push(current);
                current = '';
            } else {
                current += ch;
            }
        }
        result.push(current);
        return result;
    }

    /** Find the best matching column index */
    function findColumn(headers, candidates) {
        for (const c of candidates) {
            const idx = headers.indexOf(c);
            if (idx !== -1) return idx;
        }
        // Partial match fallback
        for (const c of candidates) {
            const idx = headers.findIndex(h => h.includes(c));
            if (idx !== -1) return idx;
        }
        return -1;
    }

    function normalizeDifficulty(d) {
        const lower = d.toLowerCase();
        if (lower.includes('easy') || lower === 'e') return 'Easy';
        if (lower.includes('hard') || lower === 'h') return 'Hard';
        return 'Medium';
    }

    function normalizeStatus(s) {
        const lower = s.toLowerCase();
        if (lower.includes('solved') || lower.includes('accepted') || lower.includes('done') || lower.includes('yes') || lower === 'ac') return 'Solved';
        if (lower.includes('attempt') || lower.includes('try') || lower.includes('partial')) return 'Attempted';
        return 'Solved';
    }

    // ═══════════════════════════════════════════════════════
    //  LOCALSTORAGE
    // ═══════════════════════════════════════════════════════

    function saveToStorage() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(problems));
        } catch (e) {
            console.warn('LocalStorage save failed:', e);
        }
    }

    function loadFromStorage() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            if (data) {
                problems = JSON.parse(data);
            }
        } catch (e) {
            console.warn('LocalStorage load failed:', e);
            problems = [];
        }
    }

    // ═══════════════════════════════════════════════════════
    //  SHOW EMPTY / DASHBOARD
    // ═══════════════════════════════════════════════════════

    function showEmptyState() {
        DOM.emptyState.classList.remove('hidden');
        DOM.dashboardSection.classList.add('hidden');
        DOM.analyticsSection.classList.add('hidden');
        DOM.problemsSection.classList.add('hidden');
        DOM.practiceSection.classList.add('hidden');
        DOM.achievementsSection.classList.add('hidden');
    }

    function showDashboard() {
        DOM.emptyState.classList.add('hidden');
        navigateTo('dashboard');
        renderAll();
    }

    // ═══════════════════════════════════════════════════════
    //  RENDER EVERYTHING
    // ═══════════════════════════════════════════════════════

    function renderAll() {
        const stats = computeStats();
        renderStats(stats);
        renderCharts(stats);
        renderTopics(stats);
        renderWeakestTopics(stats);
        renderRecommendations(stats);
        renderProblems();
        renderPracticePlan(stats);
        renderAchievements(stats);
        renderStreak(stats);
        populateTopicFilter(stats);
    }

    // ═══════════════════════════════════════════════════════
    //  COMPUTE STATS
    // ═══════════════════════════════════════════════════════

    function computeStats() {
        const total = problems.length;
        const easy = problems.filter(p => p.difficulty === 'Easy').length;
        const medium = problems.filter(p => p.difficulty === 'Medium').length;
        const hard = problems.filter(p => p.difficulty === 'Hard').length;

        // Topic breakdown
        const topicCounts = {};
        const topicDifficulty = {}; // topic → { easy, medium, hard }
        problems.forEach(p => {
            topicCounts[p.topic] = (topicCounts[p.topic] || 0) + 1;
            if (!topicDifficulty[p.topic]) {
                topicDifficulty[p.topic] = { easy: 0, medium: 0, hard: 0 };
            }
            topicDifficulty[p.topic][p.difficulty.toLowerCase()]++;
        });

        // Sort topics by count (descending)
        const topicsSorted = Object.entries(topicCounts)
            .sort((a, b) => b[1] - a[1])
            .map(([name, count]) => ({ name, count }));

        // Weakest topics — fewest problems solved (minimum 1 problem)
        const weakest = [...topicsSorted].reverse().slice(0, 5);

        // Streak calculation from dates
        const streak = computeStreak();

        // LeetCode total problems (approximate for percentage calc)
        const LC_TOTAL = Math.max(total * 1.5, 3000);
        const LC_EASY = Math.max(easy * 2, 800);
        const LC_MEDIUM = Math.max(medium * 2, 1400);
        const LC_HARD = Math.max(hard * 2, 600);

        return {
            total, easy, medium, hard,
            topicCounts, topicDifficulty, topicsSorted, weakest,
            streak,
            percentages: {
                total: Math.round((total / LC_TOTAL) * 100),
                easy: Math.round((easy / LC_EASY) * 100),
                medium: Math.round((medium / LC_MEDIUM) * 100),
                hard: Math.round((hard / LC_HARD) * 100),
            },
            topicCount: Object.keys(topicCounts).length,
        };
    }

    /**
     * Compute the maximum consecutive day streak from problem dates.
     */
    function computeStreak() {
        const datesSet = new Set();
        problems.forEach(p => {
            if (p.date) {
                const d = new Date(p.date);
                if (!isNaN(d)) datesSet.add(d.toISOString().split('T')[0]);
            }
        });

        if (datesSet.size === 0) return 0;

        const sorted = [...datesSet].sort();
        let maxStreak = 1, currentStreak = 1;

        for (let i = 1; i < sorted.length; i++) {
            const prev = new Date(sorted[i - 1]);
            const curr = new Date(sorted[i]);
            const diff = (curr - prev) / (1000 * 60 * 60 * 24);

            if (diff === 1) {
                currentStreak++;
                maxStreak = Math.max(maxStreak, currentStreak);
            } else {
                currentStreak = 1;
            }
        }

        return maxStreak;
    }

    // ═══════════════════════════════════════════════════════
    //  RENDER: STAT CARDS
    // ═══════════════════════════════════════════════════════

    function renderStats(stats) {
        // Animate count-up for each stat
        animateCountUp(DOM.totalSolved, stats.total);
        animateCountUp(DOM.easySolved, stats.easy);
        animateCountUp(DOM.mediumSolved, stats.medium);
        animateCountUp(DOM.hardSolved, stats.hard);

        // Animate progress bars (delay for visual effect)
        setTimeout(() => {
            DOM.totalProgress.style.width = stats.percentages.total + '%';
            DOM.easyProgress.style.width = stats.percentages.easy + '%';
            DOM.mediumProgress.style.width = stats.percentages.medium + '%';
            DOM.hardProgress.style.width = stats.percentages.hard + '%';

            DOM.totalPercentage.textContent = stats.percentages.total + '%';
            DOM.easyPercentage.textContent = stats.percentages.easy + '%';
            DOM.mediumPercentage.textContent = stats.percentages.medium + '%';
            DOM.hardPercentage.textContent = stats.percentages.hard + '%';
        }, 100);
    }

    /**
     * Animate a number counting up from 0 to target.
     */
    function animateCountUp(element, target) {
        const duration = 1200;
        const start = performance.now();
        const from = 0;

        function update(now) {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            // Ease out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(from + (target - from) * eased);
            element.textContent = current;
            if (progress < 1) requestAnimationFrame(update);
        }

        requestAnimationFrame(update);
    }

    // ═══════════════════════════════════════════════════════
    //  RENDER: CHARTS
    // ═══════════════════════════════════════════════════════

    function renderCharts(stats) {
        renderDifficultyChart(stats);
        renderTopicChart(stats);
    }

    function renderDifficultyChart(stats) {
        const ctx = DOM.difficultyChartCanvas.getContext('2d');

        if (difficultyChart) difficultyChart.destroy();

        difficultyChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Easy', 'Medium', 'Hard'],
                datasets: [{
                    data: [stats.easy, stats.medium, stats.hard],
                    backgroundColor: [
                        'rgba(0, 230, 118, 0.8)',
                        'rgba(255, 171, 0, 0.8)',
                        'rgba(255, 82, 82, 0.8)',
                    ],
                    borderColor: [
                        'rgba(0, 230, 118, 1)',
                        'rgba(255, 171, 0, 1)',
                        'rgba(255, 82, 82, 1)',
                    ],
                    borderWidth: 2,
                    hoverOffset: 8,
                    spacing: 3,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '68%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#8888a8',
                            padding: 20,
                            usePointStyle: true,
                            pointStyleWidth: 10,
                            font: { family: 'Inter', size: 12, weight: 500 },
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(20, 20, 40, 0.95)',
                        titleColor: '#eaeaf0',
                        bodyColor: '#b0b0c0',
                        borderColor: 'rgba(255,255,255,0.1)',
                        borderWidth: 1,
                        cornerRadius: 10,
                        padding: 12,
                        titleFont: { family: 'Inter', weight: 600 },
                        bodyFont: { family: 'Inter' },
                        callbacks: {
                            label: function (context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const pct = ((context.parsed / total) * 100).toFixed(1);
                                return ` ${context.label}: ${context.parsed} (${pct}%)`;
                            }
                        }
                    }
                },
                animation: {
                    animateRotate: true,
                    animateScale: true,
                    duration: 1000,
                    easing: 'easeOutCubic',
                }
            }
        });
    }

    function renderTopicChart(stats) {
        const ctx = DOM.topicChartCanvas.getContext('2d');

        if (topicChart) topicChart.destroy();

        const top10 = stats.topicsSorted.slice(0, 10);
        const labels = top10.map(t => t.name);
        const data = top10.map(t => t.count);

        // Generate gradient-like colors
        const colors = labels.map((_, i) => {
            const hue = 240 + (i * 25);
            return `hsla(${hue % 360}, 70%, 60%, 0.75)`;
        });

        topicChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Problems Solved',
                    data,
                    backgroundColor: colors,
                    borderColor: colors.map(c => c.replace('0.75', '1')),
                    borderWidth: 1,
                    borderRadius: 6,
                    borderSkipped: false,
                    maxBarThickness: 40,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: 'y',
                scales: {
                    x: {
                        grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false },
                        ticks: { color: '#8888a8', font: { family: 'Inter', size: 11 } },
                    },
                    y: {
                        grid: { display: false },
                        ticks: { color: '#b0b0c0', font: { family: 'Inter', size: 12, weight: 500 } },
                    }
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(20, 20, 40, 0.95)',
                        titleColor: '#eaeaf0',
                        bodyColor: '#b0b0c0',
                        borderColor: 'rgba(255,255,255,0.1)',
                        borderWidth: 1,
                        cornerRadius: 10,
                        padding: 12,
                        titleFont: { family: 'Inter', weight: 600 },
                        bodyFont: { family: 'Inter' },
                    }
                },
                animation: {
                    duration: 1200,
                    easing: 'easeOutCubic',
                }
            }
        });
    }

    // ═══════════════════════════════════════════════════════
    //  RENDER: TOPIC-WISE PROGRESS
    // ═══════════════════════════════════════════════════════

    function renderTopics(stats) {
        const maxCount = stats.topicsSorted[0]?.count || 1;

        DOM.topicsList.innerHTML = stats.topicsSorted.map(topic => {
            const pct = Math.round((topic.count / maxCount) * 100);
            const icon = TOPIC_ICONS[topic.name] || '📁';
            return `
                <div class="topic-item">
                    <span style="font-size:18px">${icon}</span>
                    <span class="topic-name">${topic.name}</span>
                    <span class="topic-count">${topic.count} solved</span>
                    <div class="topic-bar-track">
                        <div class="topic-bar-fill" style="width:${pct}%"></div>
                    </div>
                </div>
            `;
        }).join('');
    }

    // ═══════════════════════════════════════════════════════
    //  RENDER: WEAKEST TOPICS
    // ═══════════════════════════════════════════════════════

    function renderWeakestTopics(stats) {
        DOM.weakestTopics.innerHTML = stats.weakest.map((topic, i) => {
            const pctOfTotal = ((topic.count / stats.total) * 100).toFixed(1);
            return `
                <div class="weak-item">
                    <div class="weak-rank">${i + 1}</div>
                    <div class="weak-info">
                        <div class="weak-name">${TOPIC_ICONS[topic.name] || '📁'} ${topic.name}</div>
                        <div class="weak-detail">${topic.count} problem${topic.count > 1 ? 's' : ''} solved</div>
                    </div>
                    <div class="weak-percentage">${pctOfTotal}%</div>
                </div>
            `;
        }).join('');
    }

    // ═══════════════════════════════════════════════════════
    //  RENDER: RECOMMENDATIONS
    // ═══════════════════════════════════════════════════════

    function renderRecommendations(stats) {
        const recs = generateRecommendations(stats);
        DOM.recommendations.innerHTML = recs.map(rec => `
            <div class="recommendation-card">
                <div class="rec-icon">${rec.icon}</div>
                <div class="rec-title">${rec.title}</div>
                <div class="rec-desc">${rec.desc}</div>
            </div>
        `).join('');
    }

    function generateRecommendations(stats) {
        const recs = [];

        // Hard problem ratio
        const hardRatio = stats.hard / Math.max(stats.total, 1);
        if (hardRatio < 0.15) {
            recs.push({
                icon: '🎯',
                title: 'Challenge Yourself with Hard Problems',
                desc: `Only ${(hardRatio * 100).toFixed(0)}% of your solved problems are Hard. Aim for at least 15-20% to build strong problem-solving skills.`
            });
        }

        // Topic diversity
        if (stats.topicCount < 5) {
            recs.push({
                icon: '🌐',
                title: 'Diversify Your Topics',
                desc: `You've only covered ${stats.topicCount} topic${stats.topicCount > 1 ? 's' : ''}. Explore more areas like Graphs, Dynamic Programming, and Trees for a well-rounded skill set.`
            });
        }

        // Weak topic focus
        if (stats.weakest.length > 0) {
            const weakestTopic = stats.weakest[0];
            recs.push({
                icon: '⚡',
                title: `Focus on ${weakestTopic.name}`,
                desc: `${weakestTopic.name} is your weakest area with only ${weakestTopic.count} problem${weakestTopic.count > 1 ? 's' : ''} solved. Dedicate focused practice sessions to strengthen this topic.`
            });
        }

        // Easy/Medium balance
        if (stats.easy > stats.medium && stats.total > 10) {
            recs.push({
                icon: '📈',
                title: 'Level Up to Medium Problems',
                desc: `You have more Easy (${stats.easy}) than Medium (${stats.medium}) problems. Transition to more Medium-level challenges to grow your skills.`
            });
        }

        // DP specific
        const dpCount = stats.topicCounts['Dynamic Programming'] || 0;
        if (dpCount < 5) {
            recs.push({
                icon: '🧩',
                title: 'Practice Dynamic Programming',
                desc: `DP is one of the most asked topics in interviews. With only ${dpCount} DP problems solved, dedicate more time to mastering patterns like knapsack, LIS, and interval DP.`
            });
        }

        // Streak
        if (stats.streak < 3) {
            recs.push({
                icon: '🔥',
                title: 'Build a Daily Habit',
                desc: 'Consistency is key! Try solving at least one problem every day to build a strong streak and form lasting habits.'
            });
        }

        // Overall milestone
        if (stats.total < 100) {
            recs.push({
                icon: '💯',
                title: 'Aim for the Century Club',
                desc: `You've solved ${stats.total} problems. Keep pushing to reach 100 — a great milestone that shows dedication and breadth of knowledge!`
            });
        }

        // Graph recommendation
        const graphCount = stats.topicCounts['Graph'] || 0;
        if (graphCount < 5) {
            recs.push({
                icon: '🕸️',
                title: 'Strengthen Graph Skills',
                desc: `Graph problems appear frequently in interviews. Practice BFS, DFS, shortest paths, and topological sort to build confidence.`
            });
        }

        return recs.slice(0, 6); // Show max 6 recommendations
    }

    // ═══════════════════════════════════════════════════════
    //  RENDER: PROBLEMS TABLE
    // ═══════════════════════════════════════════════════════

    function renderProblems() {
        filteredProblems = [...problems];
        DOM.totalCount.textContent = problems.length;
        applyFilters();
    }

    function applyFilters() {
        const search = DOM.searchInput.value.toLowerCase().trim();
        const difficulty = DOM.difficultyFilter.value;
        const topic = DOM.topicFilter.value;
        const sort = DOM.sortBy.value;

        filteredProblems = problems.filter(p => {
            if (search && !p.title.toLowerCase().includes(search) && !p.topic.toLowerCase().includes(search)) return false;
            if (difficulty !== 'all' && p.difficulty !== difficulty) return false;
            if (topic !== 'all' && p.topic !== topic) return false;
            return true;
        });

        // Sort
        switch (sort) {
            case 'difficulty-asc':
                filteredProblems.sort((a, b) => diffOrder(a.difficulty) - diffOrder(b.difficulty));
                break;
            case 'difficulty-desc':
                filteredProblems.sort((a, b) => diffOrder(b.difficulty) - diffOrder(a.difficulty));
                break;
            case 'topic':
                filteredProblems.sort((a, b) => a.topic.localeCompare(b.topic));
                break;
            case 'name':
                filteredProblems.sort((a, b) => a.title.localeCompare(b.title));
                break;
        }

        DOM.filteredCount.textContent = filteredProblems.length;
        renderProblemTable();
    }

    function diffOrder(d) {
        return d === 'Easy' ? 1 : d === 'Medium' ? 2 : 3;
    }

    function renderProblemTable() {
        if (filteredProblems.length === 0) {
            DOM.problemsTableContainer.innerHTML = `
                <div class="no-results">
                    <div class="no-results-icon">🔍</div>
                    <p>No problems match your filters</p>
                </div>
            `;
            return;
        }

        const rows = filteredProblems.map((p, i) => `
            <tr>
                <td style="color:var(--text-muted);font-size:12px;width:40px">${i + 1}</td>
                <td><strong>${escapeHtml(p.title)}</strong></td>
                <td><span class="difficulty-tag ${p.difficulty.toLowerCase()}">${p.difficulty}</span></td>
                <td><span class="topic-tag">${escapeHtml(p.topic)}</span></td>
                <td>
                    <span class="status-dot ${p.status === 'Attempted' ? 'attempted' : p.status === 'Solved' ? '' : 'unsolved'}">
                        ${p.status}
                    </span>
                </td>
                <td style="color:var(--text-muted);font-size:13px">${p.date || '—'}</td>
            </tr>
        `).join('');

        DOM.problemsTableContainer.innerHTML = `
            <table class="problems-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Problem</th>
                        <th>Difficulty</th>
                        <th>Topic</th>
                        <th>Status</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        `;
    }

    function populateTopicFilter(stats) {
        const options = ['<option value="all">All Topics</option>'];
        stats.topicsSorted.forEach(t => {
            options.push(`<option value="${escapeHtml(t.name)}">${escapeHtml(t.name)} (${t.count})</option>`);
        });
        DOM.topicFilter.innerHTML = options.join('');
    }

    // ═══════════════════════════════════════════════════════
    //  RENDER: 7-DAY PRACTICE PLAN
    // ═══════════════════════════════════════════════════════

    function renderPracticePlan(stats) {
        const plan = generatePracticePlan(stats);

        DOM.practicePlan.innerHTML = plan.map((day, i) => {
            const dateObj = new Date();
            dateObj.setDate(dateObj.getDate() + i);
            const dateStr = dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

            const problemsList = day.problems.map(p => `
                <div class="day-problem-item">
                    <div class="day-problem-difficulty ${p.difficulty.toLowerCase()}"></div>
                    <span class="day-problem-name">${p.name}</span>
                </div>
            `).join('');

            return `
                <div class="day-card">
                    <div class="day-card-header">
                        <span class="day-label">Day ${i + 1}</span>
                        <span class="day-date">${dateStr}</span>
                    </div>
                    <div class="day-topic">
                        <span class="day-topic-icon">${TOPIC_ICONS[day.topic] || '📁'}</span>
                        <span class="day-topic-name">${day.topic}</span>
                    </div>
                    <div class="day-problems-count">${day.problems.length} problems to practice</div>
                    <div class="day-problems-list">${problemsList}</div>
                </div>
            `;
        }).join('');
    }

    /**
     * Generate a 7-day practice plan prioritizing weak topics.
     * Each day focuses on one topic with suggested practice problems.
     */
    function generatePracticePlan(stats) {
        // Problem banks per topic for suggestions
        const PROBLEM_BANK = {
            'Arrays': [
                { name: 'Subarray Sum Equals K', difficulty: 'Medium' },
                { name: 'Next Permutation', difficulty: 'Medium' },
                { name: 'Spiral Matrix', difficulty: 'Medium' },
                { name: 'Set Matrix Zeroes', difficulty: 'Medium' },
                { name: 'First Missing Positive', difficulty: 'Hard' },
            ],
            'Strings': [
                { name: 'Longest Common Prefix', difficulty: 'Easy' },
                { name: 'String to Integer (atoi)', difficulty: 'Medium' },
                { name: 'Zigzag Conversion', difficulty: 'Medium' },
                { name: 'Palindrome Partitioning', difficulty: 'Medium' },
            ],
            'Linked List': [
                { name: 'Add Two Numbers', difficulty: 'Medium' },
                { name: 'Remove Nth Node From End', difficulty: 'Medium' },
                { name: 'Reorder List', difficulty: 'Medium' },
                { name: 'Copy List with Random Pointer', difficulty: 'Medium' },
            ],
            'Trees': [
                { name: 'Maximum Depth of Binary Tree', difficulty: 'Easy' },
                { name: 'Construct Binary Tree from Preorder', difficulty: 'Medium' },
                { name: 'Path Sum III', difficulty: 'Medium' },
                { name: 'Binary Tree Maximum Path Sum', difficulty: 'Hard' },
            ],
            'Graph': [
                { name: 'Clone Graph', difficulty: 'Medium' },
                { name: 'Pacific Atlantic Water Flow', difficulty: 'Medium' },
                { name: 'Graph Valid Tree', difficulty: 'Medium' },
                { name: 'Network Delay Time', difficulty: 'Medium' },
            ],
            'Dynamic Programming': [
                { name: 'Word Break', difficulty: 'Medium' },
                { name: 'Longest Common Subsequence', difficulty: 'Medium' },
                { name: 'Minimum Path Sum', difficulty: 'Medium' },
                { name: 'Palindrome Partitioning II', difficulty: 'Hard' },
            ],
            'Binary Search': [
                { name: 'Koko Eating Bananas', difficulty: 'Medium' },
                { name: 'Search a 2D Matrix', difficulty: 'Medium' },
                { name: 'Time Based Key-Value Store', difficulty: 'Medium' },
            ],
            'Stack': [
                { name: 'Min Stack', difficulty: 'Medium' },
                { name: 'Daily Temperatures', difficulty: 'Medium' },
                { name: 'Evaluate Reverse Polish Notation', difficulty: 'Medium' },
            ],
            'Heap': [
                { name: 'Find Median from Data Stream', difficulty: 'Hard' },
                { name: 'Kth Largest Element in Array', difficulty: 'Medium' },
                { name: 'Reorganize String', difficulty: 'Medium' },
            ],
            'Backtracking': [
                { name: 'Permutations', difficulty: 'Medium' },
                { name: 'N-Queens', difficulty: 'Hard' },
                { name: 'Sudoku Solver', difficulty: 'Hard' },
            ],
            'Greedy': [
                { name: 'Jump Game II', difficulty: 'Medium' },
                { name: 'Gas Station', difficulty: 'Medium' },
                { name: 'Candy', difficulty: 'Hard' },
            ],
            'Trie': [
                { name: 'Design Add and Search Words', difficulty: 'Medium' },
                { name: 'Word Search II', difficulty: 'Hard' },
                { name: 'Replace Words', difficulty: 'Medium' },
            ],
        };

        // Prioritize weak topics, then cycle through others
        const topicQueue = [];

        // Add weakest first (2 slots each for top 3)
        stats.weakest.slice(0, 3).forEach(t => {
            topicQueue.push(t.name);
            topicQueue.push(t.name);
        });

        // Fill remaining days with other topics
        stats.topicsSorted.forEach(t => {
            if (topicQueue.length < 7 && !topicQueue.includes(t.name)) {
                topicQueue.push(t.name);
            }
        });

        // Ensure we have 7 entries
        while (topicQueue.length < 7) {
            const allTopics = Object.keys(PROBLEM_BANK);
            for (const t of allTopics) {
                if (topicQueue.length < 7) topicQueue.push(t);
            }
        }

        // Deduplicate consecutive same topics
        const planTopics = topicQueue.slice(0, 7);

        return planTopics.map(topic => {
            const bank = PROBLEM_BANK[topic] || [
                { name: `Practice ${topic} Basics`, difficulty: 'Easy' },
                { name: `${topic} Medium Challenge`, difficulty: 'Medium' },
                { name: `${topic} Advanced`, difficulty: 'Hard' },
            ];

            // Pick 2-4 problems
            const count = Math.min(bank.length, 2 + Math.floor(Math.random() * 2));
            const shuffled = [...bank].sort(() => Math.random() - 0.5);
            const selected = shuffled.slice(0, count);

            return {
                topic,
                problems: selected,
            };
        });
    }

    // ═══════════════════════════════════════════════════════
    //  RENDER: ACHIEVEMENTS
    // ═══════════════════════════════════════════════════════

    function renderAchievements(stats) {
        let unlocked = 0;

        const html = BADGES.map(badge => {
            const isUnlocked = badge.check(stats);
            if (isUnlocked) unlocked++;

            return `
                <div class="badge-card ${isUnlocked ? 'unlocked' : 'locked'}">
                    <span class="badge-icon">${badge.icon}</span>
                    <div class="badge-name">${badge.name}</div>
                    <div class="badge-desc">${badge.desc}</div>
                    <span class="badge-status ${isUnlocked ? 'status-unlocked' : 'status-locked'}">
                        ${isUnlocked ? '✓ Unlocked' : '🔒 Locked'}
                    </span>
                </div>
            `;
        }).join('');

        DOM.badgesGrid.innerHTML = html;
        DOM.unlockedCount.textContent = unlocked;
        DOM.totalBadges.textContent = BADGES.length;
    }

    // ═══════════════════════════════════════════════════════
    //  RENDER: STREAK
    // ═══════════════════════════════════════════════════════

    function renderStreak(stats) {
        animateCountUp(DOM.streakCount, stats.streak);
    }

    // ═══════════════════════════════════════════════════════
    //  TOAST NOTIFICATIONS
    // ═══════════════════════════════════════════════════════

    function showToast(type, title, message) {
        const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                <div class="toast-message">${message}</div>
            </div>
        `;

        DOM.toastContainer.appendChild(toast);

        // Auto dismiss after 4 seconds
        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }

    // ═══════════════════════════════════════════════════════
    //  UTILITIES
    // ═══════════════════════════════════════════════════════

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function debounce(fn, delay) {
        let timer;
        return function (...args) {
            clearTimeout(timer);
            timer = setTimeout(() => fn.apply(this, args), delay);
        };
    }

    // ─── Start the application ──────────────────────────────
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
