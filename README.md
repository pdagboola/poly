# Polymarket Analytics

A comprehensive analytics platform for analyzing prediction market trading performance on Polymarket. This application processes trading activity data to provide insights into win rates, profitability, and portfolio performance.

## Project Purpose

This platform enables users to analyze their Polymarket trading history by providing:

- **Performance Metrics**: Win rate, ROI, and realized P&L calculations
- **Portfolio Analysis**: Breakdown of closed versus open positions
- **Trading Activity**: Volume and market engagement statistics
- **Time Series Analysis**: Chronological profit and loss tracking

All analytics are computed from official Polymarket API data, ensuring accuracy and reliability.

## Getting Started

### Prerequisites

- Node.js 16 or higher
- npm or yarn package manager

### Installation

```bash
git clone <repository-url>
cd polymarket-analytics
npm install
```

### Running Locally

Start the development server:

```bash
npm run dev
```

Or start the production server:

```bash
npm start
```

The application will be available at `http://localhost:3003` (or the port specified in `server.js`).

### Usage

1. Enter a valid Ethereum wallet address (0x...)
2. Select a date range for analysis
3. Click "Run Analysis" to process trading data
4. Review the analytics dashboard with metrics and breakdowns

## Backend Architecture

### Service Pipeline

The backend processes data through a sequential pipeline of specialized services:

1. **Data Ingestion** (`dataIngestionService.js`)
   - Fetches user activity records from Polymarket Activity API
   - Retrieves current open positions from Polymarket Positions API
   - Handles pagination and date range filtering
   - Validates input parameters (wallet address, date range)

2. **Normalization** (`normalizationService.js`)
   - Organizes activity records by market (conditionId)
   - Categorizes activities: trades, redemptions, and other types
   - Creates indexed data structures for efficient processing
   - Builds a set of markets with open positions

3. **Market State Determination** (`marketStateService.js`)
   - Classifies markets as open or closed
   - Open: Market appears in current positions
   - Closed: Market appears in activity but not in positions
   - Does not infer closure from redemption events alone

4. **Capital Flow Calculation** (`capitalFlowService.js`)
   - Computes capital deployed per market (net BUY minus SELL)
   - Calculates capital returned (redemption payouts)
   - Determines realized P&L per market
   - Separates realized (closed markets) from unrealized (open markets) P&L

5. **Global Metrics Aggregation** (`globalMetricsService.js`)
   - Calculates total trading volume (sum of absolute trade values)
   - Counts total markets traded
   - Computes ROI for closed markets only
   - Calculates win rate based on market outcomes (not individual trades)
   - Tracks unclosed positions count

6. **Profit Over Time** (`profitOverTimeService.js`)
   - Generates chronological P&L time series
   - Processes trades and redemptions in timestamp order
   - Maintains running balance (BUY subtracts, SELL/REDEEM adds)

7. **Validation** (`validationService.js`)
   - Validates input parameters (wallet format, date ranges)
   - Ensures data integrity (finite numbers, valid structures)
   - Enforces business logic (open markets excluded from ROI/win rate)
   - Hard-fail on validation errors to prevent incorrect results

8. **Output Contract** (`outputContractService.js`)
   - Creates standardized response format
   - Ensures consistent API response structure
   - Validates output against defined contract

### API Endpoints

**GET `/api/analytics/:wallet`**
- Parameters: `startDate` (YYYY-MM-DD), `endDate` (YYYY-MM-DD)
- Returns: Complete analytics results including metrics, breakdowns, and validation status
- Example: `/api/analytics/0x29d683970afb6f722ea1f9d4417c7ee7057cd57f?startDate=2024-01-01&endDate=2024-12-31`

**GET `/api/analytics/:wallet/status`**
- Returns: Wallet status indicating presence of active positions
- Response includes position count and active/inactive status

### Data Flow

```
User Request
    ↓
Input Validation
    ↓
Data Ingestion (Polymarket APIs)
    ↓
Normalization & Indexing
    ↓
Market State Classification
    ↓
Capital Flow Calculation
    ↓
Global Metrics Aggregation
    ↓
Time Series Generation
    ↓
Validation & Integrity Checks
    ↓
Standardized Output
    ↓
API Response
```

## Frontend Architecture

### Component Structure

The frontend is built as a single-page application with the following components:

**Application Controller** (`app.js`)
- Manages multi-step user journey (wallet input → date selection → analysis)
- Handles form validation and state management
- Coordinates API calls and response handling
- Manages UI state transitions (loading, results, errors)

**API Client** (`apiClient.js`)
- Encapsulates all backend API communication
- Provides typed response contracts matching backend structure
- Handles error categorization and user-friendly messaging
- Implements retry logic for transient failures

**User Interface** (`index.html`, `style.css`)
- Step-by-step input flow with progress indicators
- Metrics summary display with clear visual hierarchy
- Markets breakdown table (open vs closed)
- Error states with actionable guidance
- Loading states with progress feedback

### State Management

**Cached State** (localStorage)
- Wallet address and date range preferences
- Persisted across sessions for convenience

**Non-Cached State**
- Analysis results are never cached
- Always fetched fresh from backend API
- Ensures data accuracy and consistency

**Cache Invalidation**
- Analysis data cleared when wallet changes
- Analysis data cleared when date range changes
- Analysis data cleared on page refresh

### User Journey

1. **Wallet Input**: User enters Ethereum address with real-time validation
2. **Date Selection**: User selects analysis period with range validation
3. **Analysis Execution**: System fetches data and processes analytics
4. **Results Display**: Metrics shown with progressive disclosure of details
5. **Error Handling**: Clear messaging for any issues encountered

## Metrics Derivation

### Win Rate

**Calculation**: Number of winning closed markets / Total closed markets

**Definition**: A market is considered a "win" if its realized P&L is greater than zero. Win rate is calculated at the market level, not the trade level, meaning multiple trades in the same market count as a single outcome.

**Scope**: Only closed markets are included. Open positions are excluded from win rate calculations.

### ROI (Return on Investment)

**Calculation**: Sum of realized P&L for closed markets / Sum of capital deployed for closed markets

**Definition**: ROI measures the return on capital invested in resolved markets. It represents the percentage return on deployed capital.

**Scope**: Only closed markets are included. Markets with zero capital deployed are excluded to prevent division by zero.

### Realized P&L

**Calculation**: Capital returned - Capital deployed

**Definition**: 
- Capital deployed: Net position value (total BUY trades minus total SELL trades)
- Capital returned: Total redemption payouts received

**Scope**: Only includes closed markets. Open positions contribute to unrealized P&L, which is tracked separately.

### Total Volume

**Calculation**: Sum of absolute values of all trade amounts (usdcSize)

**Definition**: Represents the total trading activity regardless of direction (buy or sell).

**Scope**: Includes all trades within the selected date range.

### Markets Traded

**Calculation**: Count of distinct markets (conditionIds) with at least one trade

**Definition**: Represents the breadth of trading activity across different prediction markets.

**Scope**: Includes all markets with trading activity in the selected date range.

## Codebase Structure

```
polymarket-analytics/
├── src/
│   ├── api/
│   │   └── polymarketClient.js      # Polymarket API integration
│   ├── controllers/
│   │   └── analyticsController.js    # Request handlers
│   ├── routes/
│   │   └── analyzerRoutes.js       # Express route definitions
│   ├── services/                    # Business logic services
│   │   ├── dataIngestionService.js
│   │   ├── normalizationService.js
│   │   ├── marketStateService.js
│   │   ├── capitalFlowService.js
│   │   ├── globalMetricsService.js
│   │   ├── profitOverTimeService.js
│   │   ├── validationService.js
│   │   ├── outputContractService.js
│   │   └── positionService.js
│   ├── types/
│   │   └── analytics.js             # Shared type definitions
│   └── utils/
│       ├── retryRequest.js         # API retry logic
│       └── validation.js           # Input validation utilities
├── public/                          # Frontend assets
│   ├── apiClient.js                # Frontend API client
│   ├── app.js                      # Frontend application logic
│   ├── index.html                  # Main HTML template
│   └── style.css                   # Stylesheet
├── server.js                       # Application entry point
└── package.json                    # Dependencies and scripts
```

### Shared Type Definitions

Type definitions are centralized in `src/types/analytics.js` to ensure consistency between backend and frontend:

- `AnalysisResult`: Core analytics metrics structure
- `ApiResponse`: Complete API response format
- `WalletStatus`: Wallet status check response
- `ErrorResponse`: Standardized error format

This single source of truth prevents inconsistencies and simplifies maintenance.

## Configuration

### Environment Variables

- `PORT`: Server port (default: 3003)
- `NODE_ENV`: Environment mode (development/production)

### Date Range Limits

- Maximum analysis period: 400 days
- Recommended range: 30-90 days for optimal performance
- Date ranges are validated to ensure start date precedes end date

## API Response Format

### Analytics Response

```json
{
  "wallet": "0x29d683970afb6f722ea1f9d4417c7ee7057cd57f",
  "dateRange": {
    "start": "2024-01-01",
    "end": "2024-12-31",
    "startTimestamp": 1704067200,
    "endTimestamp": 1735689600
  },
  "analysisResult": {
    "totalVolumeUsd": 1770952.61,
    "totalMarketsTraded": 20,
    "closedMarkets": 13,
    "openMarkets": 7,
    "winRate": 0.615,
    "roi": -0.0721,
    "realizedPnl": -6195.10,
    "openMarketIds": ["0x...", "0x..."]
  },
  "details": {
    "activityCount": 567,
    "positionCount": 7,
    "marketsAnalyzed": 20,
    "capitalFlows": [...],
    "globalMetrics": {...},
    "pnlSeries": [...],
    "marketStates": {...}
  },
  "validation": {
    "passed": true,
    "timestamp": "2024-01-15T12:00:00.000Z"
  }
}
```

### Error Response

```json
{
  "error": "Invalid wallet address",
  "message": "Wallet address must be a valid Ethereum address (0x...)"
}
```

## Data Sources

### Polymarket APIs

- **Activity API**: Provides historical trading activity records
- **Positions API**: Provides current open position holdings

All data is fetched directly from Polymarket's official Data API endpoints. The application does not store or cache trading data beyond the current session.

## Limitations and Considerations

### Data Availability

- Analysis is limited to data available through Polymarket APIs
- Historical data availability may vary by market and time period
- Real-time position data may have slight delays

### Performance

- Large date ranges (300+ days) may increase processing time
- High-activity wallets (500+ trades) may require longer analysis time
- API rate limits are respected with automatic retry logic

### Accuracy

- All calculations use 4-decimal precision for financial values
- Market state determination relies on current position data
- Open positions are excluded from ROI and win rate calculations

## Error Handling

The application provides clear, user-friendly error messages for common scenarios:

- **Invalid wallet address**: Format validation with helpful hints
- **Empty activity range**: Guidance on selecting different parameters
- **API failures**: Network and server error handling with retry options
- **Rate limiting**: Clear messaging about request limits
- **Validation errors**: Specific feedback on input issues

All errors avoid technical jargon and provide actionable guidance.

## Development

### Code Standards

- Services follow single responsibility principle
- No duplicated logic across services
- Comprehensive input and data validation
- Clear separation between backend and frontend concerns

### Testing

Run syntax checks:

```bash
node -c src/app.js
node -c src/controllers/analyticsController.js
node -c public/app.js
```

### Dependencies

Key dependencies:
- `express`: Web server framework
- `axios`: HTTP client for API requests
- `cors`: Cross-origin resource sharing
- `nodemon`: Development server with auto-reload

## License

This project is licensed under the MIT License.

## Disclaimer

This analytics platform is for informational purposes only. All data is sourced from Polymarket APIs and should not be considered financial advice. Trading prediction markets involves significant risk of loss.
