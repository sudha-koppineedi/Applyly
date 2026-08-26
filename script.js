// ===== Job Tracker Application =====

class JobTracker {
    constructor() {
        this.jobs = [];
        this.filteredJobs = [];
        this.currentEditingId = null;
        this.draggedCard = null;
        this.statuses = ['Applied', 'Screening', 'Interview', 'Offer', 'Rejected'];
        this.db = null;
        this.currentResumeFile = null;
        this.init();
    }

    init() {
        this.initIndexedDB().then(() => {
            this.loadTheme();
            this.loadJobs();
            this.setupEventListeners();
            this.render();
        });
    }

    // ===== IndexedDB Management =====
    initIndexedDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open('ApplylyDB', 1);
            
            request.onerror = () => {
                console.error('IndexedDB error:', request.error);
                reject(request.error);
            };
            
            request.onsuccess = () => {
                this.db = request.result;
                resolve();
            };
            
            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('resumes')) {
                    db.createObjectStore('resumes', { keyPath: 'jobId' });
                }
            };
        });
    }

    async saveResume(jobId, file) {
        if (!this.db) {
            this.showNotification('Database not initialized', 'error');
            return false;
        }

        try {
            const arrayBuffer = await file.arrayBuffer();
            const resume = {
                jobId: jobId,
                fileName: file.name,
                fileSize: file.size,
                fileType: file.type,
                fileData: arrayBuffer,
                uploadDate: new Date().toISOString()
            };

            return new Promise((resolve, reject) => {
                const transaction = this.db.transaction(['resumes'], 'readwrite');
                const store = transaction.objectStore('resumes');
                const request = store.put(resume);

                request.onerror = () => reject(request.error);
                request.onsuccess = () => resolve(true);
            });
        } catch (error) {
            console.error('Error saving resume:', error);
            return false;
        }
    }

    async getResume(jobId) {
        if (!this.db) return null;

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['resumes'], 'readonly');
            const store = transaction.objectStore('resumes');
            const request = store.get(jobId);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
        });
    }

    async deleteResume(jobId) {
        if (!this.db) return false;

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['resumes'], 'readwrite');
            const store = transaction.objectStore('resumes');
            const request = store.delete(jobId);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(true);
        });
    }

    downloadResume(resume) {
        const blob = new Blob([resume.fileData], { type: resume.fileType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = resume.fileName;
        link.click();
        URL.revokeObjectURL(url);
        this.showNotification(`Downloaded: ${resume.fileName}`, 'success');
    }

    viewResume(resume) {
        const blob = new Blob([resume.fileData], { type: resume.fileType });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
        // Note: URL is not revoked here to keep window open
    }

    // ===== LocalStorage Management =====
    loadJobs() {
        try {
            const stored = localStorage.getItem('applylyApplications');
            if (stored) {
                this.jobs = JSON.parse(stored);
                this.filteredJobs = [...this.jobs];
            } else {
                this.addSampleJobs();
            }
        } catch (error) {
            console.error('Error loading jobs:', error);
            this.jobs = [];
            this.filteredJobs = [];
        }
    }

    saveJobs() {
        try {
            localStorage.setItem('applylyApplications', JSON.stringify(this.jobs));
        } catch (error) {
            console.error('Error saving jobs:', error);
            this.showNotification('Error saving jobs', 'error');
        }
    }

    loadTheme() {
        const theme = localStorage.getItem('applylyTheme') || 'light';
        this.setTheme(theme, false);
    }

    saveTheme(theme) {
        localStorage.setItem('applylyTheme', theme);
    }

    setTheme(theme, notify = true) {
        document.documentElement.setAttribute('data-theme', theme);
        const lightBtn = document.querySelector('.theme-option[data-theme="light"]');
        const darkBtn = document.querySelector('.theme-option[data-theme="dark"]');
        
        if (theme === 'light') {
            lightBtn?.classList.add('active');
            darkBtn?.classList.remove('active');
        } else {
            darkBtn?.classList.add('active');
            lightBtn?.classList.remove('active');
        }
        
        if (notify) {
            this.saveTheme(theme);
        }
    }

    // ===== Sample Data =====
    addSampleJobs() {
        const sampleJobs = [
            {
                id: this.generateId(),
                company: 'Google',
                role: 'Senior Software Engineer',
                location: 'Bangalore, India',
                jobType: 'Full-time',
                applicationDate: '2026-08-15',
                url: 'https://www.google.com/careers/',
                status: 'Interview',
                priority: 'High',
                salary: '40-50 LPA',
                recruiterName: 'John Doe',
                recruiterEmail: 'john@google.com',
                notes: 'Strong opportunity, technical round passed'
            },
            {
                id: this.generateId(),
                company: 'Microsoft',
                role: 'Software Developer',
                location: 'Hyderabad, India',
                jobType: 'Full-time',
                applicationDate: '2026-08-20',
                url: 'https://www.microsoft.com/careers/',
                status: 'Applied',
                priority: 'High',
                salary: '35-45 LPA',
                recruiterName: 'Sarah Smith',
                recruiterEmail: 'sarah@microsoft.com',
                notes: 'Product engineering role'
            },
            {
                id: this.generateId(),
                company: 'Amazon',
                role: 'Backend Engineer',
                location: 'Bangalore, India',
                jobType: 'Full-time',
                applicationDate: '2026-08-10',
                url: 'https://www.amazon.jobs/',
                status: 'Screening',
                priority: 'Medium',
                salary: '38-48 LPA',
                recruiterName: 'Mike Johnson',
                recruiterEmail: 'mike@amazon.com',
                notes: 'AWS and cloud focus'
            },
            {
                id: this.generateId(),
                company: 'Meta',
                role: 'Full Stack Engineer',
                location: 'Remote',
                jobType: 'Full-time',
                applicationDate: '2026-08-05',
                url: 'https://www.metacareers.com/',
                status: 'Offer',
                priority: 'High',
                salary: '45-55 LPA',
                recruiterName: 'Emma Wilson',
                recruiterEmail: 'emma@meta.com',
                notes: 'Awaiting offer letter'
            },
            {
                id: this.generateId(),
                company: 'Infosys',
                role: 'Senior Consultant',
                location: 'Pune, India',
                jobType: 'Full-time',
                applicationDate: '2026-08-01',
                url: 'https://www.infosys.com/careers/',
                status: 'Rejected',
                priority: 'Low',
                salary: '28-35 LPA',
                recruiterName: 'Rajesh Kumar',
                recruiterEmail: 'rajesh@infosys.com',
                notes: 'Feedback: overqualified'
            }
        ];

        this.jobs = sampleJobs;
        this.filteredJobs = [...this.jobs];
        this.saveJobs();
    }

    // ===== Job Operations =====
    addJob(jobData) {
        const errors = this.validateJob(jobData);
        if (errors.length > 0) {
            return { success: false, errors };
        }

        const job = {
            id: this.generateId(),
            ...jobData,
            applicationDate: jobData.applicationDate || new Date().toISOString().split('T')[0]
        };

        this.jobs.push(job);
        this.applyFilters();
        this.saveJobs();
        return { success: true };
    }

    updateJob(id, jobData) {
        const errors = this.validateJob(jobData);
        if (errors.length > 0) {
            return { success: false, errors };
        }

        const index = this.jobs.findIndex(j => j.id === id);
        if (index !== -1) {
            this.jobs[index] = { ...this.jobs[index], ...jobData };
            this.applyFilters();
            this.saveJobs();
            return { success: true };
        }
        return { success: false, errors: ['Job not found'] };
    }

    async deleteJob(id) {
        const index = this.jobs.findIndex(j => j.id === id);
        if (index !== -1) {
            this.jobs.splice(index, 1);
            await this.deleteResume(id);
            this.applyFilters();
            this.saveJobs();
            return true;
        }
        return false;
    }

    validateJob(jobData) {
        const errors = [];
        
        if (!jobData.company || jobData.company.trim() === '') {
            errors.push('Company name is required');
        }
        if (!jobData.role || jobData.role.trim() === '') {
            errors.push('Job role is required');
        }
        if (!jobData.applicationDate) {
            errors.push('Application date is required');
        }
        if (!jobData.status || jobData.status === '') {
            errors.push('Status is required');
        }
        
        if (jobData.url && jobData.url.trim() !== '') {
            if (!this.isValidUrl(jobData.url)) {
                errors.push('Job URL must be a valid http:// or https:// URL');
            }
        }
        
        if (jobData.recruiterEmail && jobData.recruiterEmail.trim() !== '') {
            if (!this.isValidEmail(jobData.recruiterEmail)) {
                errors.push('Recruiter email is not valid');
            }
        }
        
        return errors;
    }

    isValidUrl(url) {
        try {
            const urlObj = new URL(url);
            return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
        } catch {
            return false;
        }
    }

    isValidEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    // ===== Filtering & Sorting =====
    applyFilters() {
        const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
        const statusFilter = document.getElementById('statusFilter')?.value || '';
        const jobTypeFilter = document.getElementById('jobTypeFilter')?.value || '';
        const priorityFilter = document.getElementById('priorityFilter')?.value || '';

        this.filteredJobs = this.jobs.filter(job => {
            const matchesSearch = searchTerm === '' || 
                job.company.toLowerCase().includes(searchTerm) ||
                job.role.toLowerCase().includes(searchTerm) ||
                (job.location && job.location.toLowerCase().includes(searchTerm)) ||
                (job.recruiterName && job.recruiterName.toLowerCase().includes(searchTerm));

            const matchesStatus = statusFilter === '' || job.status === statusFilter;
            const matchesType = jobTypeFilter === '' || job.jobType === jobTypeFilter;
            const matchesPriority = priorityFilter === '' || job.priority === priorityFilter;

            return matchesSearch && matchesStatus && matchesType && matchesPriority;
        });

        this.applySorting();
    }

    applySorting() {
        const sortValue = document.getElementById('sortInput')?.value || 'newest';

        switch (sortValue) {
            case 'oldest':
                this.filteredJobs.sort((a, b) => new Date(a.applicationDate) - new Date(b.applicationDate));
                break;
            case 'company-asc':
                this.filteredJobs.sort((a, b) => a.company.localeCompare(b.company));
                break;
            case 'company-desc':
                this.filteredJobs.sort((a, b) => b.company.localeCompare(a.company));
                break;
            case 'priority':
                const priorityOrder = { 'High': 0, 'Medium': 1, 'Low': 2 };
                this.filteredJobs.sort((a, b) => 
                    (priorityOrder[a.priority] || 3) - (priorityOrder[b.priority] || 3)
                );
                break;
            case 'newest':
            default:
                this.filteredJobs.sort((a, b) => new Date(b.applicationDate) - new Date(a.applicationDate));
                break;
        }
    }

    // ===== Statistics =====
    updateStats() {
        const total = this.jobs.length;
        const applied = this.jobs.filter(j => j.status === 'Applied').length;
        const screening = this.jobs.filter(j => j.status === 'Screening').length;
        const interview = this.jobs.filter(j => j.status === 'Interview').length;
        const offer = this.jobs.filter(j => j.status === 'Offer').length;
        const rejected = this.jobs.filter(j => j.status === 'Rejected').length;

        document.getElementById('totalStat').textContent = total;
        document.getElementById('appliedStat').textContent = applied;
        document.getElementById('screeningStat').textContent = screening;
        document.getElementById('interviewStat').textContent = interview;
        document.getElementById('offerStat').textContent = offer;
        document.getElementById('rejectedStat').textContent = rejected;

        this.updateConversionRates(total, interview, offer, rejected);
    }

    updateConversionRates(total, interview, offer, rejected) {
        const interviewRate = total > 0 ? Math.round((interview / total) * 100) : 0;
        const offerRate = total > 0 ? Math.round((offer / total) * 100) : 0;
        const rejectionRate = total > 0 ? Math.round((rejected / total) * 100) : 0;

        document.getElementById('interviewRate').textContent = `${interviewRate}%`;
        document.getElementById('offerRate').textContent = `${offerRate}%`;
        document.getElementById('rejectionRate').textContent = `${rejectionRate}%`;
    }

    // ===== Rendering =====
    render() {
        this.updateStats();
        this.renderKanban();
        this.renderRecentApplications();
        this.renderApplicationsList();
        this.renderAnalytics();
    }

    renderKanban() {
        const kanbanBoard = document.getElementById('kanbanBoard');
        if (!kanbanBoard) return;

        kanbanBoard.innerHTML = '';

        if (this.filteredJobs.length === 0 && Object.values(document.querySelectorAll('#statusFilter, #jobTypeFilter, #priorityFilter, #searchInput')).some(el => el.value)) {
            kanbanBoard.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <div class="empty-state-icon">📭</div>
                    <h3>No applications found</h3>
                    <p>Try adjusting your filters or search terms</p>
                </div>
            `;
            return;
        }

        this.statuses.forEach(status => {
            const column = document.createElement('div');
            column.className = 'kanban-column';
            column.dataset.status = status;

            const jobsInStatus = this.filteredJobs.filter(j => j.status === status);

            const header = document.createElement('div');
            header.className = 'column-header';
            header.innerHTML = `
                <div class="column-title">${status}</div>
                <div class="column-count">${jobsInStatus.length}</div>
            `;

            const cards = document.createElement('div');
            cards.className = 'column-cards';
            cards.addEventListener('dragover', (e) => this.handleDragOver(e));
            cards.addEventListener('drop', (e) => this.handleDrop(e, status));

            if (jobsInStatus.length === 0) {
                cards.innerHTML = '<div class="empty-message">No applications here</div>';
            } else {
                jobsInStatus.forEach(job => {
                    cards.appendChild(this.createJobCard(job));
                });
            }

            column.appendChild(header);
            column.appendChild(cards);
            kanbanBoard.appendChild(column);
        });
    }

    createJobCard(job) {
        const card = document.createElement('div');
        card.className = 'job-card';
        card.draggable = true;
        card.dataset.jobId = job.id;

        const initials = job.company.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

        card.innerHTML = `
            <div class="card-header">
                <div class="company-logo">${initials}</div>
                <div class="card-title-group">
                    <div class="card-company">${job.company}</div>
                    <div class="card-role">${job.role}</div>
                    ${job.priority ? `<div class="card-badges"><span class="badge badge-priority ${job.priority.toLowerCase()}">${job.priority}</span></div>` : ''}
                </div>
            </div>
            ${job.location ? `<div class="card-location"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>${job.location}</div>` : ''}
            ${job.jobType ? `<div class="card-type">${job.jobType}</div>` : ''}
            <div class="card-meta">Applied ${this.formatDate(job.applicationDate)}</div>
            <div class="card-resume" id="resume-${job.id}">📄 Checking...</div>
            <div class="card-actions">
                <button class="btn-open-job" ${!job.url ? 'disabled' : ''} onclick="jobTracker.openJobUrl('${job.url || ''}')" title="${job.url ? 'Open job posting' : 'No job URL'}">${job.url ? 'Open Job' : 'No Link'}</button>
                <select class="move-dropdown" onchange="jobTracker.moveJobFromDropdown('${job.id}', this.value)">
                    <option value="">Move to...</option>
                    ${this.statuses.map(s => `<option value="${s}" ${s === job.status ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
                <button class="btn-view" onclick="jobTracker.viewJobDetails('${job.id}')" title="View details">View</button>
                <button class="btn-edit" onclick="jobTracker.editJob('${job.id}')" title="Edit">Edit</button>
                <button class="btn-delete" onclick="jobTracker.confirmDelete('${job.id}')" title="Delete">Delete</button>
            </div>
        `;

        card.addEventListener('dragstart', (e) => this.handleDragStart(e, job.id));
        card.addEventListener('dragend', (e) => this.handleDragEnd(e));

        // Load resume info asynchronously
        this.loadResumeIndicator(job.id);

        return card;
    }

    async loadResumeIndicator(jobId) {
        const resume = await this.getResume(jobId);
        const indicator = document.getElementById(`resume-${jobId}`);
        if (indicator) {
            if (resume) {
                indicator.textContent = `📄 ${resume.fileName}`;
                indicator.title = `Resume: ${resume.fileName}`;
            } else {
                indicator.textContent = '📄 No Resume';
                indicator.style.color = 'var(--text-tertiary)';
            }
        }
    }

    renderRecentApplications() {
        const recentList = document.getElementById('recentList');
        if (!recentList) return;

        const recent = this.jobs.sort((a, b) => new Date(b.applicationDate) - new Date(a.applicationDate)).slice(0, 5);

        if (recent.length === 0) {
            recentList.innerHTML = '<div class="empty-message">No applications yet</div>';
            return;
        }

        recentList.innerHTML = recent.map(job => `
            <div class="recent-item" onclick="jobTracker.viewJobDetails('${job.id}')">
                <div class="recent-item-left">
                    <div class="recent-item-company">${job.company}</div>
                    <div class="recent-item-role">${job.role}</div>
                    <div class="recent-item-meta">
                        <span>${this.formatDate(job.applicationDate)}</span>
                    </div>
                </div>
                <span class="recent-item-status badge" style="background-color: var(--bg-tertiary);">${job.status}</span>
            </div>
        `).join('');
    }

    renderApplicationsList() {
        const listContainer = document.getElementById('applicationsList');
        if (!listContainer) return;

        if (this.filteredJobs.length === 0) {
            listContainer.innerHTML = '<div class="empty-message" style="grid-column: 1 / -1; padding: 3rem 1rem;">No applications to display</div>';
            return;
        }

        listContainer.innerHTML = this.filteredJobs.map(job => {
            const initials = job.company.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
            return `
                <div class="job-card" style="display: flex; flex-direction: column;" data-job-id="${job.id}">
                    <div class="card-header">
                        <div class="company-logo">${initials}</div>
                        <div class="card-title-group">
                            <div class="card-company">${job.company}</div>
                            <div class="card-role">${job.role}</div>
                            ${job.priority ? `<div class="card-badges"><span class="badge badge-priority ${job.priority.toLowerCase()}">${job.priority}</span></div>` : ''}
                        </div>
                    </div>
                    ${job.location ? `<div class="card-location"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>${job.location}</div>` : ''}
                    ${job.jobType ? `<div class="card-type">${job.jobType}</div>` : ''}
                    <div class="card-meta">Applied ${this.formatDate(job.applicationDate)}</div>
                    <div class="card-resume" id="resume-${job.id}">📄 Checking...</div>
                    <div class="card-actions">
                        <button class="btn-open-job" ${!job.url ? 'disabled' : ''} onclick="jobTracker.openJobUrl('${job.url || ''}')" title="${job.url ? 'Open job posting' : 'No job URL'}">${job.url ? 'Open Job' : 'No Link'}</button>
                        <button class="btn-view" onclick="jobTracker.viewJobDetails('${job.id}')" title="View details">View</button>
                        <button class="btn-edit" onclick="jobTracker.editJob('${job.id}')" title="Edit">Edit</button>
                        <button class="btn-delete" onclick="jobTracker.confirmDelete('${job.id}')" title="Delete">Delete</button>
                    </div>
                </div>
            `;
        }).join('');

        // Load resume indicators for all cards
        this.filteredJobs.forEach(job => {
            this.loadResumeIndicator(job.id);
        });
    }

    renderAnalytics() {
        this.renderStatusChart();
        this.renderTimelineChart();
    }

    renderStatusChart() {
        const svg = document.getElementById('statusChart');
        if (!svg) return;

        svg.innerHTML = '';

        const statuses = ['Applied', 'Screening', 'Interview', 'Offer', 'Rejected'];
        const counts = statuses.map(s => this.jobs.filter(j => j.status === s).length);
        const total = counts.reduce((a, b) => a + b, 0);

        if (total === 0) {
            svg.innerHTML = '<text x="200" y="150" text-anchor="middle" dy="0.3em" fill="currentColor">No data</text>';
            return;
        }

        const colors = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#ef4444'];
        let currentAngle = -90;

        const radius = 80;
        const centerX = 200;
        const centerY = 150;

        counts.forEach((count, i) => {
            const sliceAngle = (count / total) * 360;
            const endAngle = currentAngle + sliceAngle;
            
            const startRad = (currentAngle * Math.PI) / 180;
            const endRad = (endAngle * Math.PI) / 180;
            
            const x1 = centerX + radius * Math.cos(startRad);
            const y1 = centerY + radius * Math.sin(startRad);
            const x2 = centerX + radius * Math.cos(endRad);
            const y2 = centerY + radius * Math.sin(endRad);
            
            const largeArc = sliceAngle > 180 ? 1 : 0;
            
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', `M ${centerX} ${centerY} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`);
            path.setAttribute('fill', colors[i]);
            svg.appendChild(path);
            
            currentAngle = endAngle;
        });

        const legend = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        statuses.forEach((status, i) => {
            const legendY = 40 + i * 25;
            
            const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.setAttribute('x', '300');
            rect.setAttribute('y', legendY);
            rect.setAttribute('width', '15');
            rect.setAttribute('height', '15');
            rect.setAttribute('fill', colors[i]);
            legend.appendChild(rect);
            
            const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            text.setAttribute('x', '325');
            text.setAttribute('y', legendY + 12);
            text.setAttribute('fill', 'currentColor');
            text.textContent = `${status} (${counts[i]})`;
            legend.appendChild(text);
        });
        
        svg.appendChild(legend);
    }

    renderTimelineChart() {
        const svg = document.getElementById('timelineChart');
        if (!svg) return;

        svg.innerHTML = '';

        const sortedJobs = [...this.jobs].sort((a, b) => new Date(a.applicationDate) - new Date(b.applicationDate));
        if (sortedJobs.length === 0) {
            svg.innerHTML = '<text x="400" y="150" text-anchor="middle" dy="0.3em" fill="currentColor">No data</text>';
            return;
        }

        const chartPadding = 60;
        const chartWidth = 800 - 2 * chartPadding;
        const chartHeight = 300 - 2 * chartPadding;

        const minDate = new Date(sortedJobs[0].applicationDate);
        const maxDate = new Date(sortedJobs[sortedJobs.length - 1].applicationDate);
        const dateDiff = maxDate - minDate;
        const daysDiff = dateDiff === 0 ? 1 : Math.ceil(dateDiff / (1000 * 60 * 60 * 24));

        const pointData = sortedJobs.map((job, index) => {
            const jobDate = new Date(job.applicationDate);
            const daysFromStart = (jobDate - minDate) / (1000 * 60 * 60 * 24);
            const x = chartPadding + (daysFromStart / daysDiff) * chartWidth;
            const y = chartPadding + chartHeight;

            return { x, y, index: index + 1 };
        });

        pointData.forEach((point, i) => {
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', point.x);
            circle.setAttribute('cy', point.y - (point.index % 80) - 20);
            circle.setAttribute('r', '4');
            circle.setAttribute('fill', '#3b82f6');
            svg.appendChild(circle);

            if (i > 0) {
                const prevPoint = pointData[i - 1];
                const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                line.setAttribute('x1', prevPoint.x);
                line.setAttribute('y1', prevPoint.y - (prevPoint.index % 80) - 20);
                line.setAttribute('x2', point.x);
                line.setAttribute('y2', point.y - (point.index % 80) - 20);
                line.setAttribute('stroke', '#3b82f6');
                line.setAttribute('stroke-width', '2');
                line.setAttribute('stroke-dasharray', '4');
                svg.insertBefore(line, svg.firstChild);
            }
        });

        const baselineY = chartPadding + chartHeight;
        const baseline = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        baseline.setAttribute('x1', chartPadding);
        baseline.setAttribute('y1', baselineY);
        baseline.setAttribute('x2', 800 - chartPadding);
        baseline.setAttribute('y2', baselineY);
        baseline.setAttribute('stroke', 'currentColor');
        baseline.setAttribute('stroke-width', '2');
        baseline.setAttribute('opacity', '0.3');
        svg.insertBefore(baseline, svg.firstChild);

        const yAxisLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        yAxisLine.setAttribute('x1', chartPadding);
        yAxisLine.setAttribute('y1', chartPadding);
        yAxisLine.setAttribute('x2', chartPadding);
        yAxisLine.setAttribute('y2', baselineY);
        yAxisLine.setAttribute('stroke', 'currentColor');
        yAxisLine.setAttribute('stroke-width', '2');
        yAxisLine.setAttribute('opacity', '0.3');
        svg.insertBefore(yAxisLine, svg.firstChild);

        const title = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        title.setAttribute('x', '400');
        title.setAttribute('y', '25');
        title.setAttribute('text-anchor', 'middle');
        title.setAttribute('fill', 'currentColor');
        title.setAttribute('font-weight', 'bold');
        title.textContent = `Applications Timeline (${sortedJobs.length} total)`;
        svg.appendChild(title);
    }

    // ===== Drag and Drop =====
    handleDragStart(e, jobId) {
        this.draggedCard = jobId;
        e.target.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', jobId);
    }

    handleDragEnd(e) {
        e.target.classList.remove('dragging');
    }

    handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    }

    handleDrop(e, newStatus) {
        e.preventDefault();
        const jobId = e.dataTransfer.getData('text/plain');
        this.moveJob(jobId, newStatus);
    }

    moveJob(jobId, newStatus) {
        const job = this.jobs.find(j => j.id === jobId);
        if (job && job.status !== newStatus) {
            const oldStatus = job.status;
            job.status = newStatus;
            this.saveJobs();
            this.applyFilters();
            this.render();
            this.showNotification(`✓ ${job.company} moved to ${newStatus}`, 'success');
        }
    }

    moveJobFromDropdown(jobId, newStatus) {
        if (newStatus) {
            this.moveJob(jobId, newStatus);
        }
    }

    // ===== Modals =====
    async openAddJobModal() {
        this.currentEditingId = null;
        this.currentResumeFile = null;
        this.resetJobForm();
        document.getElementById('modalTitle').textContent = 'Add Job Application';
        await this.setupResumeUploadHandlers();
        this.showModal('jobModal');
    }

    async editJob(jobId) {
        const job = this.jobs.find(j => j.id === jobId);
        if (!job) return;

        this.currentEditingId = jobId;
        this.currentResumeFile = null;
        document.getElementById('modalTitle').textContent = 'Edit Job Application';

        document.getElementById('company').value = job.company;
        document.getElementById('role').value = job.role;
        document.getElementById('location').value = job.location || '';
        document.getElementById('jobType').value = job.jobType || '';
        document.getElementById('applicationDate').value = job.applicationDate;
        document.getElementById('status').value = job.status;
        document.getElementById('priority').value = job.priority || '';
        document.getElementById('salary').value = job.salary || '';
        document.getElementById('url').value = job.url || '';
        document.getElementById('recruiterName').value = job.recruiterName || '';
        document.getElementById('recruiterEmail').value = job.recruiterEmail || '';
        document.getElementById('notes').value = job.notes || '';

        await this.setupResumeUploadHandlers();
        await this.loadExistingResume(jobId);

        this.showModal('jobModal');
    }

    async viewJobDetails(jobId) {
        const job = this.jobs.find(j => j.id === jobId);
        if (!job) return;

        const detailsContent = document.getElementById('detailsContent');
        const resume = await this.getResume(jobId);

        detailsContent.innerHTML = `
            <div class="detail-item">
                <span class="detail-label">Company</span>
                <span class="detail-value">${job.company}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Job Role</span>
                <span class="detail-value">${job.role}</span>
            </div>
            ${job.location ? `
            <div class="detail-item">
                <span class="detail-label">Location</span>
                <span class="detail-value">${job.location}</span>
            </div>
            ` : ''}
            ${job.jobType ? `
            <div class="detail-item">
                <span class="detail-label">Job Type</span>
                <span class="detail-value">${job.jobType}</span>
            </div>
            ` : ''}
            <div class="detail-item">
                <span class="detail-label">Application Date</span>
                <span class="detail-value">${this.formatDate(job.applicationDate)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Status</span>
                <span class="detail-value"><span class="badge" style="background-color: var(--bg-tertiary);">${job.status}</span></span>
            </div>
            ${job.priority ? `
            <div class="detail-item">
                <span class="detail-label">Priority</span>
                <span class="detail-value"><span class="badge badge-priority ${job.priority.toLowerCase()}">${job.priority}</span></span>
            </div>
            ` : ''}
            ${job.salary ? `
            <div class="detail-item">
                <span class="detail-label">Salary</span>
                <span class="detail-value">${job.salary}</span>
            </div>
            ` : ''}
            ${job.recruiterName ? `
            <div class="detail-item">
                <span class="detail-label">Recruiter Name</span>
                <span class="detail-value">${job.recruiterName}</span>
            </div>
            ` : ''}
            ${job.recruiterEmail ? `
            <div class="detail-item">
                <span class="detail-label">Recruiter Email</span>
                <span class="detail-value">${job.recruiterEmail}</span>
            </div>
            ` : ''}
            ${job.url ? `
            <div class="detail-item">
                <span class="detail-label">Job URL</span>
                <span class="detail-value"><a href="${job.url}" target="_blank" rel="noopener noreferrer" style="color: var(--color-primary); text-decoration: underline;">${job.url}</a></span>
            </div>
            ` : ''}
            ${resume ? `
            <div class="detail-item">
                <span class="detail-label">Resume Used</span>
                <span class="detail-value">${resume.fileName}</span>
            </div>
            ` : ''}
            ${job.notes ? `
            <div class="detail-item">
                <span class="detail-label">Notes</span>
                <span class="detail-value">${job.notes}</span>
            </div>
            ` : ''}
            <div class="detail-actions">
                ${job.url ? `<button class="btn btn-primary" onclick="jobTracker.openJobUrl('${job.url}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>Open Job Posting</button>` : ''}
                ${resume ? `
                    <button class="btn btn-secondary" onclick="jobTracker.viewResumeFromDetails('${jobId}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>View Resume</button>
                    <button class="btn btn-secondary" onclick="jobTracker.downloadResumeFromDetails('${jobId}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>Download</button>
                ` : ''}
                <button class="btn btn-secondary" onclick="jobTracker.editJob('${job.id}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>Edit</button>
            </div>
        `;

        this.showModal('detailsModal');
    }

    async viewResumeFromDetails(jobId) {
        const resume = await this.getResume(jobId);
        if (resume) {
            this.viewResume(resume);
        }
    }

    async downloadResumeFromDetails(jobId) {
        const resume = await this.getResume(jobId);
        if (resume) {
            this.downloadResume(resume);
        }
    }

    confirmDelete(jobId) {
        const job = this.jobs.find(j => j.id === jobId);
        if (!job) return;

        document.getElementById('confirmTitle').textContent = 'Delete Application';
        document.getElementById('confirmMessage').textContent = `Are you sure you want to delete the application for ${job.company}? This action cannot be undone.`;

        const confirmBtn = document.getElementById('confirmConfirm');
        confirmBtn.onclick = async () => {
            if (await this.deleteJob(jobId)) {
                this.showNotification(`✓ ${job.company} application deleted`, 'success');
                this.render();
                this.hideModal('confirmModal');
            }
        };

        this.showModal('confirmModal');
    }

    showModal(modalId) {
        document.getElementById(modalId).classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    hideModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
        document.body.style.overflow = '';
    }

    resetJobForm() {
        document.getElementById('jobForm').reset();
        document.getElementById('applicationDate').value = new Date().toISOString().split('T')[0];
        document.getElementById('formErrors').classList.remove('show');
        document.getElementById('formErrors').innerHTML = '';
        this.currentResumeFile = null;
        this.updateResumePreview(null);
        document.getElementById('resumeUpload').value = '';
    }

    // ===== Import/Export =====
    exportToCSV() {
        if (this.jobs.length === 0) {
            this.showNotification('No jobs to export', 'warning');
            return;
        }

        const headers = ['Company', 'Role', 'Location', 'Job Type', 'Application Date', 'Job URL', 'Status', 'Priority', 'Salary', 'Recruiter Name', 'Recruiter Email', 'Notes'];
        
        const rows = this.jobs.map(job => [
            this.escapeCSV(job.company),
            this.escapeCSV(job.role),
            this.escapeCSV(job.location || ''),
            this.escapeCSV(job.jobType || ''),
            job.applicationDate,
            this.escapeCSV(job.url || ''),
            job.status,
            job.priority || '',
            this.escapeCSV(job.salary || ''),
            this.escapeCSV(job.recruiterName || ''),
            job.recruiterEmail || '',
            this.escapeCSV(job.notes || '')
        ]);

        const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
        
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Applyly-Export-${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
        window.URL.revokeObjectURL(url);

        this.showNotification('✓ Jobs exported to CSV', 'success');
    }

    escapeCSV(value) {
        if (!value) return '""';
        if (typeof value !== 'string') value = String(value);
        if (value.includes(',') || value.includes('"') || value.includes('\n')) {
            return '"' + value.replace(/"/g, '""') + '"';
        }
        return '"' + value + '"';
    }

    importFromJSON() {
        document.getElementById('fileInput').click();
    }

    handleFileSelect(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const imported = JSON.parse(event.target.result);
                
                if (!Array.isArray(imported)) {
                    this.showNotification('Invalid JSON: Expected an array of jobs', 'error');
                    return;
                }

                let addedCount = 0;
                const errors = [];

                imported.forEach((job, index) => {
                    const validationErrors = this.validateJob(job);
                    if (validationErrors.length > 0) {
                        errors.push(`Job ${index + 1}: ${validationErrors.join(', ')}`);
                    } else {
                        const newJob = {
                            id: this.generateId(),
                            company: job.company,
                            role: job.role,
                            location: job.location || '',
                            jobType: job.jobType || '',
                            applicationDate: job.applicationDate,
                            url: job.url || '',
                            status: job.status,
                            priority: job.priority || '',
                            salary: job.salary || '',
                            recruiterName: job.recruiterName || '',
                            recruiterEmail: job.recruiterEmail || '',
                            notes: job.notes || ''
                        };
                        this.jobs.push(newJob);
                        addedCount++;
                    }
                });

                if (addedCount > 0) {
                    this.saveJobs();
                    this.applyFilters();
                    this.render();
                    this.showNotification(`✓ Imported ${addedCount} job(s)`, 'success');
                }

                if (errors.length > 0) {
                    this.showNotification(`⚠ ${errors.length} job(s) skipped due to errors`, 'warning');
                }
            } catch (error) {
                this.showNotification('Invalid JSON file', 'error');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    }

    clearAllData() {
        document.getElementById('confirmTitle').textContent = 'Clear All Applications';
        document.getElementById('confirmMessage').textContent = 'Are you sure you want to delete all applications? This action cannot be undone.';

        const confirmBtn = document.getElementById('confirmConfirm');
        confirmBtn.textContent = 'Delete All';
        confirmBtn.onclick = async () => {
            // Delete all resumes from IndexedDB
            for (const job of this.jobs) {
                await this.deleteResume(job.id);
            }
            this.jobs = [];
            this.filteredJobs = [];
            this.saveJobs();
            this.render();
            this.showNotification('All applications deleted', 'success');
            this.hideModal('confirmModal');
            confirmBtn.textContent = 'Confirm';
        };

        this.showModal('confirmModal');
    }

    // ===== Notifications =====
    showNotification(message, type = 'success') {
        const container = document.getElementById('notificationContainer');
        
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        
        const icons = {
            success: '✓',
            error: '✕',
            warning: '⚠',
            info: 'ℹ'
        };

        notification.innerHTML = `
            <span class="notification-icon">${icons[type]}</span>
            <span>${message}</span>
        `;

        container.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideInRight 0.3s ease reverse';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    // ===== Utilities =====
    generateId() {
        return 'job_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        const formattedDate = date.toLocaleDateString('en-US', options);
        return formattedDate;
    }

    openJobUrl(url) {
        if (!url) {
            this.showNotification('No job URL available', 'warning');
            return;
        }
        
        if (!this.isValidUrl(url)) {
            this.showNotification('Invalid job URL', 'error');
            return;
        }
        
        window.open(url, '_blank', 'noopener,noreferrer');
    }

    // ===== Event Setup =====
    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-item').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchView(e.target.closest('.nav-item').dataset.view));
        });

        // Add Job
        document.getElementById('addJobBtn')?.addEventListener('click', () => this.openAddJobModal());
        document.getElementById('addJobBtn2')?.addEventListener('click', () => this.openAddJobModal());

        // Form
        document.getElementById('jobForm')?.addEventListener('submit', (e) => this.handleFormSubmit(e));
        document.getElementById('cancelBtn')?.addEventListener('click', () => this.hideModal('jobModal'));

        // Search & Filter
        document.getElementById('searchInput')?.addEventListener('input', () => {
            this.applyFilters();
            this.render();
        });

        document.getElementById('statusFilter')?.addEventListener('change', () => {
            this.applyFilters();
            this.render();
        });

        document.getElementById('jobTypeFilter')?.addEventListener('change', () => {
            this.applyFilters();
            this.render();
        });

        document.getElementById('priorityFilter')?.addEventListener('change', () => {
            this.applyFilters();
            this.render();
        });

        document.getElementById('sortInput')?.addEventListener('change', () => {
            this.applyFilters();
            this.render();
        });

        document.getElementById('clearFiltersBtn')?.addEventListener('click', () => {
            document.getElementById('searchInput').value = '';
            document.getElementById('statusFilter').value = '';
            document.getElementById('jobTypeFilter').value = '';
            document.getElementById('priorityFilter').value = '';
            document.getElementById('sortInput').value = 'newest';
            this.applyFilters();
            this.render();
            this.showNotification('Filters cleared', 'info');
        });

        // Import/Export
        document.getElementById('importBtn')?.addEventListener('click', () => this.importFromJSON());
        document.getElementById('importBtnSettings')?.addEventListener('click', () => this.importFromJSON());
        document.getElementById('exportBtn')?.addEventListener('click', () => this.exportToCSV());
        document.getElementById('exportBtnSettings')?.addEventListener('click', () => this.exportToCSV());
        document.getElementById('fileInput')?.addEventListener('change', (e) => this.handleFileSelect(e));

        // Theme
        document.getElementById('themeToggle')?.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            this.setTheme(newTheme);
        });

        document.querySelectorAll('.theme-option').forEach(btn => {
            btn.addEventListener('click', () => {
                this.setTheme(btn.dataset.theme);
            });
        });

        // Settings
        document.getElementById('clearAllBtn')?.addEventListener('click', () => this.clearAllData());

        // Modal controls
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                this.hideModal(modal.id);
            });
        });

        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.hideModal(modal.id);
                }
            });
        });

        // Sidebar toggle
        document.querySelector('.sidebar-toggle')?.addEventListener('click', () => {
            document.querySelector('.sidebar').classList.toggle('expanded');
        });
    }

    async handleFormSubmit(e) {
        e.preventDefault();

        const formErrors = document.getElementById('formErrors');
        formErrors.classList.remove('show');
        formErrors.innerHTML = '';

        const jobData = {
            company: document.getElementById('company').value.trim(),
            role: document.getElementById('role').value.trim(),
            location: document.getElementById('location').value.trim(),
            jobType: document.getElementById('jobType').value,
            applicationDate: document.getElementById('applicationDate').value,
            status: document.getElementById('status').value,
            priority: document.getElementById('priority').value,
            salary: document.getElementById('salary').value.trim(),
            url: document.getElementById('url').value.trim(),
            recruiterName: document.getElementById('recruiterName').value.trim(),
            recruiterEmail: document.getElementById('recruiterEmail').value.trim(),
            notes: document.getElementById('notes').value.trim()
        };

        let jobId = this.currentEditingId;
        let isNewJob = false;

        if (this.currentEditingId) {
            const result = this.updateJob(this.currentEditingId, jobData);
            if (!result.success) {
                formErrors.classList.add('show');
                formErrors.innerHTML = '<ul>' + result.errors.map(e => `<li>${e}</li>`).join('') + '</ul>';
                return;
            }
            this.showNotification(`✓ Job updated successfully`, 'success');
        } else {
            const result = this.addJob(jobData);
            if (!result.success) {
                formErrors.classList.add('show');
                formErrors.innerHTML = '<ul>' + result.errors.map(e => `<li>${e}</li>`).join('') + '</ul>';
                return;
            }
            jobId = this.jobs[this.jobs.length - 1].id;
            isNewJob = true;
            this.showNotification(`✓ Job application added successfully`, 'success');
        }

        // Handle resume upload
        if (this.currentResumeFile) {
            const success = await this.saveResume(jobId, this.currentResumeFile);
            if (success) {
                this.showNotification(`✓ Resume saved: ${this.currentResumeFile.name}`, 'success');
            } else {
                this.showNotification('Error saving resume', 'error');
            }
            this.currentResumeFile = null;
        }

        this.hideModal('jobModal');
        this.render();
    }

    handleResumeUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        if (!this.isValidResumeFile(file)) {
            this.showNotification('Only PDF, DOC, and DOCX files are allowed', 'error');
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            this.showNotification('File size must be less than 10MB', 'error');
            return;
        }

        this.currentResumeFile = file;
        this.updateResumePreview(file);
    }

    updateResumePreview(file) {
        const uploadArea = document.getElementById('resumeUploadArea');
        const preview = document.getElementById('resumePreview');
        const placeholder = uploadArea.querySelector('.resume-upload-placeholder');

        if (file) {
            placeholder.style.display = 'none';
            preview.style.display = 'block';

            const fileSize = (file.size / 1024).toFixed(2);
            document.getElementById('resumeName').textContent = file.name;
            document.getElementById('resumeMeta').textContent = `${file.type} • ${fileSize} KB`;
        } else {
            placeholder.style.display = 'flex';
            preview.style.display = 'none';
            this.currentResumeFile = null;
        }
    }

    isValidResumeFile(file) {
        const validTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        return validTypes.includes(file.type) || /\.(pdf|doc|docx)$/i.test(file.name);
    }

    async loadExistingResume(jobId) {
        const resume = await this.getResume(jobId);
        if (resume) {
            document.getElementById('resumeName').textContent = resume.fileName;
            const fileSize = (resume.fileSize / 1024).toFixed(2);
            document.getElementById('resumeMeta').textContent = `${resume.fileType} • ${fileSize} KB`;
            document.getElementById('resumeUploadArea').querySelector('.resume-upload-placeholder').style.display = 'none';
            document.getElementById('resumePreview').style.display = 'block';

            document.getElementById('removeResumeBtn').onclick = () => this.removeResumeFromForm();
            document.getElementById('replaceResumeBtn').onclick = () => document.getElementById('resumeUpload').click();

            return resume;
        } else {
            document.getElementById('resumeUploadArea').querySelector('.resume-upload-placeholder').style.display = 'flex';
            document.getElementById('resumePreview').style.display = 'none';
            return null;
        }
    }

    removeResumeFromForm() {
        this.currentResumeFile = null;
        document.getElementById('resumeUpload').value = '';
        this.updateResumePreview(null);
    }

    async setupResumeUploadHandlers() {
        const resumeUpload = document.getElementById('resumeUpload');
        const resumeUploadArea = document.getElementById('resumeUploadArea');

        if (!resumeUpload) return;

        resumeUpload.addEventListener('change', (e) => this.handleResumeUpload(e));

        // Drag and drop
        resumeUploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            resumeUploadArea.classList.add('dragover');
        });

        resumeUploadArea.addEventListener('dragleave', () => {
            resumeUploadArea.classList.remove('dragover');
        });

        resumeUploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            resumeUploadArea.classList.remove('dragover');
            const file = e.dataTransfer.files[0];
            if (file) {
                const dataTransfer = new DataTransfer();
                dataTransfer.items.add(file);
                resumeUpload.files = dataTransfer.files;
                this.handleResumeUpload({ target: { files: dataTransfer.files } });
            }
        });

        resumeUploadArea.addEventListener('click', () => {
            resumeUpload.click();
        });
    }

    switchView(viewName) {
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        document.getElementById(viewName + 'View').classList.add('active');

        document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-view="${viewName}"]`).classList.add('active');
    }
}

// ===== Initialize Application =====
let jobTracker;

document.addEventListener('DOMContentLoaded', () => {
    jobTracker = new JobTracker();
});
