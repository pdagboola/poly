// Polymarket Analytics - UX-Focused User Journey
class AnalyticsApp {
    constructor() {
        this.apiClient = new AnalyticsApiClient();

        // Step elements
        this.steps = {
            1: document.getElementById('step1'),
            2: document.getElementById('step2'),
            3: document.getElementById('step3')
        };

        // Form elements
        this.walletInput = document.getElementById('wallet');
        this.startDateInput = document.getElementById('startDate');
        this.endDateInput = document.getElementById('endDate');

        // Button elements
        this.walletContinueBtn = document.getElementById('walletContinue');
        this.dateBackBtn = document.getElementById('dateBack');
        this.dateContinueBtn = document.getElementById('dateContinue');
        this.analysisBackBtn = document.getElementById('analysisBack');
        this.runAnalysisBtn = document.getElementById('runAnalysis');

        // Other sections
        this.loadingSection = document.getElementById('loadingSection');
        this.resultsSection = document.getElementById('resultsSection');
        this.errorSection = document.getElementById('errorSection');

        // Results elements
        this.viewDetailsBtn = document.getElementById('viewDetails');
        this.newAnalysisBtn = document.getElementById('newAnalysis');
        this.retryBtn = document.getElementById('retryAnalysis');
        this.startOverBtn = document.getElementById('startOver');

        // State management - only cache wallet and date range
        this.currentStep = 1;
        this.analysisData = null; // Always fresh from API, never cached

        this.init();
    }

    // State Management - Only cache wallet and date range
    saveState() {
        const state = {
            wallet: this.walletInput.value.trim(),
            startDate: this.startDateInput.value,
            endDate: this.endDateInput.value,
            timestamp: Date.now()
        };
        localStorage.setItem('polymarket-analytics-state', JSON.stringify(state));
    }

    loadState() {
        try {
            const state = JSON.parse(localStorage.getItem('polymarket-analytics-state'));
            if (state && state.timestamp) {
                // Check if state is not too old (24 hours)
                const age = Date.now() - state.timestamp;
                if (age < 24 * 60 * 60 * 1000) {
                    this.walletInput.value = state.wallet || '';
                    this.startDateInput.value = state.startDate || '';
                    this.endDateInput.value = state.endDate || '';
                    return true;
                }
            }
        } catch (error) {
            console.log('Could not load saved state:', error);
        }
        return false;
    }

    clearState() {
        localStorage.removeItem('polymarket-analytics-state');
        this.analysisData = null;
    }

    invalidateCache() {
        console.log('Invalidating cache - clearing analysis data');
        this.analysisData = null;
    }

    // Check if current inputs match cached state
    hasValidCache() {
        try {
            const cached = JSON.parse(localStorage.getItem('polymarket-analytics-state'));
            if (!cached) return false;

            const currentWallet = this.walletInput.value.trim();
            const currentStart = this.startDateInput.value;
            const currentEnd = this.endDateInput.value;

            return cached.wallet === currentWallet &&
                   cached.startDate === currentStart &&
                   cached.endDate === currentEnd;
        } catch {
            return false;
        }
    }

    // Ensure data consistency - analysis data only valid if inputs haven't changed
    getValidAnalysisData() {
        if (!this.analysisData || !this.hasValidCache()) {
            console.log('Analysis data invalidated due to input changes');
            this.analysisData = null;
            return null;
        }
        return this.analysisData;
    }

    init() {
        this.setupEventListeners();

        // Clear analysis data on hard refresh/page reload
        this.invalidateCache();

        // Load cached wallet and date range (but not analysis data)
        const hasCachedState = this.loadState();

        if (!hasCachedState) {
            this.setDefaultDates();
        }

        this.validateWalletInput(); // Initial wallet validation
        this.validateDateRange(); // Initial date validation
        this.showStep(1);

        // Handle page visibility changes (tab switching, etc.)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                // Page became hidden - save current state
                this.saveState();
            } else {
                // Page became visible - validate cached state is still relevant
                if (!this.hasValidCache()) {
                    this.invalidateCache();
                }
            }
        });
    }

    setupEventListeners() {
        // Step 1: Wallet input
        this.walletInput.addEventListener('input', () => {
            this.invalidateCache(); // Clear analysis data when wallet changes
            this.validateWalletInput();
        });
        this.walletContinueBtn.addEventListener('click', (e) => {
            console.log('Continue button clicked');
            // Add visual feedback
            this.walletContinueBtn.style.transform = 'scale(0.95)';
            setTimeout(() => {
                this.walletContinueBtn.style.transform = '';
            }, 100);

            this.saveState(); // Save wallet to cache
            this.nextStep();
        });

        // Step 2: Date range
        this.dateBackBtn.addEventListener('click', () => this.previousStep());
        this.dateContinueBtn.addEventListener('click', (e) => {
            console.log('Date continue button clicked, disabled:', this.dateContinueBtn.disabled);
            this.saveState(); // Save date range to cache
            this.nextStep();
        });

        // Date validation - invalidate cache on change
        [this.startDateInput, this.endDateInput].forEach(input => {
            input.addEventListener('change', () => {
                this.invalidateCache(); // Clear analysis data when dates change
                this.validateDateRange();
            });
        });

        // Step 3: Analysis
        this.analysisBackBtn.addEventListener('click', () => this.previousStep());
        this.runAnalysisBtn.addEventListener('click', () => this.runAnalysis());

        // Results
        this.viewDetailsBtn.addEventListener('click', () => this.showDetails());
        this.newAnalysisBtn.addEventListener('click', () => this.startNewAnalysis());

        // Error handling
        this.retryBtn.addEventListener('click', () => this.retryLastAnalysis());
        this.startOverBtn.addEventListener('click', () => this.resetApp());
    }

    setDefaultDates() {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setMonth(startDate.getMonth() - 1);

        this.startDateInput.value = startDate.toISOString().split('T')[0];
        this.endDateInput.value = endDate.toISOString().split('T')[0];
    }

    showStep(stepNumber) {
        // Hide all steps
        Object.values(this.steps).forEach(step => step.classList.add('hidden'));

        // Show target step
        this.steps[stepNumber].classList.remove('hidden');

        // Run validation for the new step
        if (stepNumber === 2) {
            this.validateDateRange();
        }

        // Update progress indicator
        this.updateProgressIndicator(stepNumber);

        this.currentStep = stepNumber;
    }

    updateProgressIndicator(activeStep) {
        const steps = document.querySelectorAll('.progress-step');
        steps.forEach((step, index) => {
            const stepNumber = index + 1;
            step.classList.toggle('active', stepNumber <= activeStep);
        });
    }

    validateWalletInput() {
        const wallet = this.walletInput.value.trim();
        const hintEl = document.getElementById('walletHint');

        if (wallet.length === 0) {
            hintEl.textContent = 'Enter an Ethereum wallet address (0x...)';
            hintEl.className = 'input-hint';
            this.walletContinueBtn.disabled = false; // Allow continue to show validation
            this.walletInput.classList.remove('error');
            return false;
        }

        // Check basic format
        if (!wallet.startsWith('0x')) {
            hintEl.textContent = 'Ethereum addresses must start with "0x"';
            hintEl.className = 'input-hint error';
            this.walletContinueBtn.disabled = true;
            this.walletInput.classList.add('error');
            return false;
        }

        if (wallet.length !== 42) {
            hintEl.textContent = 'Ethereum addresses must be 42 characters long (including 0x)';
            hintEl.className = 'input-hint error';
            this.walletContinueBtn.disabled = true;
            this.walletInput.classList.add('error');
            return false;
        }

        // Check full format
        if (this.isValidWalletAddress(wallet)) {
            hintEl.textContent = '✓ Valid Ethereum address';
            hintEl.className = 'input-hint success';
            this.walletContinueBtn.disabled = false;
            this.walletInput.classList.remove('error');
            this.walletContinueBtn.style.opacity = '1';
            console.log('Button enabled');
            return true;
        } else {
            hintEl.textContent = '✗ Invalid characters in Ethereum address';
            hintEl.className = 'input-hint error';
            this.walletContinueBtn.disabled = true;
            this.walletInput.classList.add('error');
            console.log('Button disabled - invalid address');
            return false;
        }
    }

    validateDateRange() {
        const startDate = this.startDateInput.value;
        const endDate = this.endDateInput.value;

        console.log('Validating dates:', startDate, 'to', endDate);

        this.startDateInput.classList.remove('error');
        this.endDateInput.classList.remove('error');

            if (!startDate || !endDate) {
            console.log('Missing dates, disabling button');
            this.dateContinueBtn.disabled = true;
            return false;
        }

        const start = new Date(startDate);
        const end = new Date(endDate);
        const now = new Date();

        // Check if dates are in the future (too far ahead)
        if (start > now) {
            console.log('Start date is in the future');
            this.startDateInput.classList.add('error');
            this.dateContinueBtn.disabled = true;
            return false;
        }

        // Check if end date is after start date
        if (start > end) {
            console.log('Start date after end date, disabling button');
            this.startDateInput.classList.add('error');
            this.endDateInput.classList.add('error');
            this.dateContinueBtn.disabled = true;
            return false;
        }

        // Check for reasonable date range (not too far in the past)
        const oneYearAgo = new Date();
        oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 2);
        if (start < oneYearAgo) {
            console.log('Date range too far in the past');
            this.startDateInput.classList.add('error');
            this.dateContinueBtn.disabled = true;
            return false;
        }

        console.log('Dates valid, enabling button');
        this.dateContinueBtn.disabled = false;
        return true;
    }

    nextStep() {
        console.log('nextStep called, current step:', this.currentStep);

        if (this.currentStep < 3) {
            // Validate current step before proceeding
            if (this.currentStep === 1) {
                const isValid = this.validateWalletInput();
                if (!isValid) {
                    console.log('Step 1 validation failed');
                    return;
                }
            }
            if (this.currentStep === 2 && !this.validateDateRange()) {
                console.log('Step 2 validation failed');
                return;
            }

            // Update preview for step 3
            if (this.currentStep === 2) {
                this.updateAnalysisPreview();
            }

            console.log('Moving to step', this.currentStep + 1);
            this.showStep(this.currentStep + 1);
        }
    }

    previousStep() {
        if (this.currentStep > 1) {
            this.showStep(this.currentStep - 1);
        }
    }

    updateAnalysisPreview() {
        const wallet = this.walletInput.value.trim();
        const startDate = this.startDateInput.value;
        const endDate = this.endDateInput.value;

        document.getElementById('previewWallet').textContent = `${wallet.slice(0, 6)}...${wallet.slice(-4)}`;
        document.getElementById('previewPeriod').textContent =
            `${new Date(startDate).toLocaleDateString()} - ${new Date(endDate).toLocaleDateString()}`;
    }

    async runAnalysis() {
        this.hideError();

        // Switch to loading state
        this.showLoading();

        try {
            const wallet = this.walletInput.value.trim();
            const startDate = this.startDateInput.value;
            const endDate = this.endDateInput.value;

            // Always fetch fresh data from API - never use cached analysis results
            console.log('Fetching fresh analysis data from API...');

            // Simulate progress steps
            await this.simulateProgressSteps();

            // Run actual analysis - fresh API call every time
            this.analysisData = await this.apiClient.analyzeWallet(wallet, startDate, endDate);

            // Store analysis metadata (not the results themselves)
            this.analysisData = {
                ...this.analysisData,
                wallet: wallet,
                dateRange: { start: startDate, end: endDate },
                fetchedAt: Date.now()
            };

            // Show results from fresh API data
            this.showResults();

        } catch (error) {
            console.error('Analysis failed:', error);
            const errorInfo = this.apiClient.handleApiError(error);
            this.showError(errorInfo);
        }
    }

    async simulateProgressSteps() {
        const steps = document.querySelectorAll('.loading-step');
        const messages = [
            'Fetching activity data...',
            'Analyzing market performance...',
            'Calculating metrics...',
            'Generating insights...'
        ];

        for (let i = 0; i < steps.length; i++) {
            // Update message
            document.getElementById('loadingMessage').textContent = messages[i];

            // Activate step
            steps.forEach(step => step.classList.remove('active'));
            steps[i].classList.add('active');

            // Wait
            await new Promise(resolve => setTimeout(resolve, 800));
        }
    }

    showLoading() {
        Object.values(this.steps).forEach(step => step.classList.add('hidden'));
        this.loadingSection.classList.remove('hidden');
        document.getElementById('progressIndicator').style.display = 'none';
    }

    showResults() {
        this.loadingSection.classList.add('hidden');
        this.resultsSection.classList.remove('hidden');

        const { analysisResult, dateRange } = this.analysisData;

        // Check for empty activity range
        if (analysisResult.totalMarketsTraded === 0) {
            this.showEmptyState('no_activity', dateRange);
            return;
        }

        // Update summary - doc-aligned presentation only
        document.getElementById('summaryWallet').textContent = `${this.analysisData.wallet.slice(0, 6)}...${this.analysisData.wallet.slice(-4)}`;
        document.getElementById('summaryPeriod').textContent =
            `${new Date(dateRange.start).toLocaleDateString()} - ${new Date(dateRange.end).toLocaleDateString()}`;

        // Display backend metrics exactly as returned (no recomputation)
        document.getElementById('summaryVolume').textContent = `$${analysisResult.totalVolumeUsd.toLocaleString()}`;
        document.getElementById('summaryMarkets').textContent = analysisResult.totalMarketsTraded;
        document.getElementById('summaryClosed').textContent = analysisResult.closedMarkets;
        document.getElementById('summaryOpen').textContent = analysisResult.openMarkets;

        // Win Rate: Show as "X / Y" where Y = closedMarkets, X = winning markets
        // NOTE: No financial calculation - just presentation formatting of backend winRate
        const winningMarkets = Math.round(analysisResult.winRate * analysisResult.closedMarkets);
        document.getElementById('summaryWinRate').textContent = `${winningMarkets} / ${analysisResult.closedMarkets}`;

        // ROI: Show as percentage
        // NOTE: No financial calculation - just presentation formatting of backend roi
        document.getElementById('summaryROI').textContent = `${(analysisResult.roi * 100).toFixed(1)}%`;

        // Initially hide detailed breakdown
        document.getElementById('resultsBreakdown').classList.add('hidden');

    // Scroll to results
        this.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    showDetails() {
        const breakdown = document.getElementById('resultsBreakdown');
        const { analysisResult } = this.analysisData;

        // Populate detailed view
        document.getElementById('overviewMarkets').textContent = analysisResult.totalMarketsTraded;
        document.getElementById('overviewClosed').textContent = analysisResult.closedMarkets;
        document.getElementById('overviewOpen').textContent = analysisResult.openMarkets;
        document.getElementById('overviewVolume').textContent = `$${analysisResult.totalVolumeUsd.toLocaleString()}`;
        document.getElementById('overviewPnL').textContent = `$${analysisResult.realizedPnl.toFixed(2)}`;
        document.getElementById('overviewROI').textContent = `${(analysisResult.roi * 100).toFixed(2)}%`;

        // Performance metrics - doc-aligned, no recomputation
        // NOTE: Just presentation formatting - all metrics computed by backend
        document.getElementById('perfWinRate').textContent = `${(analysisResult.winRate * 100).toFixed(1)}%`;
        const winningMarkets = Math.round(analysisResult.winRate * analysisResult.closedMarkets);
        document.getElementById('perfRatio').textContent = `${winningMarkets}/${analysisResult.closedMarkets}`;

        // Market positions table - show open markets only (individual closed market details not available)
        const marketsTableBody = document.getElementById('marketsTableBody');

        if (analysisResult.openMarketIds.length > 0) {
            // Show open markets
            const openMarketRows = analysisResult.openMarketIds.map(id =>
                `<tr>
                    <td>${id.slice(0, 8)}...${id.slice(-6)}</td>
                    <td><span class="market-status open">Open</span></td>
                    <td colspan="3" class="market-note">Position still active - excluded from ROI & Win Rate</td>
                </tr>`
            ).join('');

            // Add summary row for closed markets
            const closedMarketsRow = analysisResult.closedMarkets > 0 ?
                `<tr>
                    <td colspan="2">${analysisResult.closedMarkets} Closed Markets</td>
                    <td colspan="3" class="market-note">Aggregated in summary metrics above</td>
                </tr>` : '';

            marketsTableBody.innerHTML = openMarketRows + closedMarketsRow;
        } else if (analysisResult.closedMarkets > 0) {
            // Only closed markets
            marketsTableBody.innerHTML =
                `<tr>
                    <td colspan="2">${analysisResult.closedMarkets} Closed Markets</td>
                    <td colspan="3" class="market-note">Individual market details not available in this view</td>
                </tr>`;
        } else {
            // No markets at all
            marketsTableBody.innerHTML =
                `<tr>
                    <td colspan="5" class="empty-state">
                        <div class="empty-state-icon">📊</div>
                        <div class="empty-state-title">No Trading Activity</div>
                        <div class="empty-state-description">No markets found in the selected date range.</div>
                    </td>
                </tr>`;
        }

        breakdown.classList.remove('hidden');
        breakdown.scrollIntoView({ behavior: 'smooth', block: 'start' });

        // Setup tab functionality
        this.setupTabs();
    }

    setupTabs() {
        const tabBtns = document.querySelectorAll('.tab-btn');
        const tabPanes = document.querySelectorAll('.tab-pane');

        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                // Remove active class from all tabs
                tabBtns.forEach(b => b.classList.remove('active'));
                tabPanes.forEach(p => p.classList.remove('active'));

                // Add active class to clicked tab
                btn.classList.add('active');
                const tabId = btn.dataset.tab + 'Tab';
                document.getElementById(tabId).classList.add('active');
            });
        });
    }

    startNewAnalysis() {
        this.resetApp();
    }

    retryLastAnalysis() {
        // Always fetch fresh data - never rely on cached analysis results
        console.log('Retrying analysis - fetching fresh data from API');
        this.runAnalysis();
    }

    resetApp() {
        // Clear all cached state
        this.clearState();
        this.currentStep = 1;

        // Reset form
        this.walletInput.value = '';
        this.setDefaultDates();

        // Reset validation states
        this.validateWalletInput();
        this.validateDateRange();

        // Hide all sections
        this.hideAllSections();

        // Show first step
        this.showStep(1);
        document.getElementById('progressIndicator').style.display = 'block';
    }

    hideAllSections() {
        Object.values(this.steps).forEach(step => step.classList.add('hidden'));
        this.loadingSection.classList.add('hidden');
        this.resultsSection.classList.add('hidden');
        this.errorSection.classList.add('hidden');
    }

    showError(errorInfo) {
        this.hideAllSections();

        // Handle both old string format and new object format
        if (typeof errorInfo === 'string') {
            // Legacy string format
            document.getElementById('errorTitle').textContent = 'Analysis Error';
            document.getElementById('errorMessage').textContent = errorInfo;
            document.getElementById('errorIcon').textContent = '⚠️';
        } else {
            // New structured error format
            document.getElementById('errorTitle').textContent = errorInfo.title;
            document.getElementById('errorMessage').textContent = errorInfo.message;
            document.getElementById('errorIcon').textContent = errorInfo.icon;

            // Show/hide retry button based on error type
            const retryBtn = document.getElementById('retryAnalysis');
            const shouldShowRetry = !['validation', 'no_data'].includes(errorInfo.type);
            retryBtn.style.display = shouldShowRetry ? 'inline-block' : 'none';
        }

        this.errorSection.classList.remove('hidden');
    }

    showEmptyState(type, dateRange) {
        this.hideAllSections();

        let title, message, icon;

        switch (type) {
            case 'no_activity':
                title = 'No Trading Activity';
                message = `No trades were found for this wallet address between ${new Date(dateRange.start).toLocaleDateString()} and ${new Date(dateRange.end).toLocaleDateString()}. Try selecting a different date range or wallet address.`;
                icon = '📭';
                break;
            case 'invalid_wallet':
                title = 'Invalid Wallet Address';
                message = 'The wallet address you entered doesn\'t appear to be a valid Ethereum address. Please check the format and try again.';
                icon = '❌';
                break;
            default:
                title = 'No Data Available';
                message = 'No trading data could be found for the selected criteria.';
                icon = '📊';
        }

        document.getElementById('errorTitle').textContent = title;
        document.getElementById('errorMessage').textContent = message;
        document.getElementById('errorIcon').textContent = icon;

        // Hide retry button for empty states
        document.getElementById('retryAnalysis').style.display = 'none';

        this.errorSection.classList.remove('hidden');
    }

    hideError() {
        this.errorSection.classList.add('hidden');
    }

    isValidWalletAddress(address) {
        return /^0x[a-fA-F0-9]{40}$/.test(address);
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new AnalyticsApp();
});