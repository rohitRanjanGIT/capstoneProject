# MERN Error Analyzer with Gemini AI

A minimal MERN stack application that generates sample runtime errors and uses Google's Gemini AI to provide intelligent error analysis and suggested fixes.

## Features

- **Frontend (React)**: Simple UI with a button to trigger error analysis
- **Backend (Node.js + Express)**: API endpoint that generates sample errors and calls Gemini AI
- **AI Analysis**: Uses Google's Gemini API to explain errors and suggest fixes
- **Real-time Display**: Shows original error, stack trace, and AI-generated explanations

## Tech Stack

- **Frontend**: React, Axios, CSS
- **Backend**: Node.js, Express, CORS, dotenv
- **AI**: Google Generative AI (@google/generative-ai)
- **Module System**: ES Modules

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Google Gemini API key

## Setup Instructions

### 1. Get Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Copy the API key for the next step

### 2. Backend Setup

```bash
# Install backend dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env and add your Gemini API key
# GEMINI_API_KEY=your_actual_api_key_here
```

### 3. Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install frontend dependencies
npm install
```

## Running the Application

### Start Backend Server (Terminal 1)

```bash
# From project root
npm start
```

Backend will run on http://localhost:5000

### Start Frontend Server (Terminal 2)

```bash
# From project root
cd frontend
npm start
```

Frontend will run on http://localhost:3000

## Usage

1. Open your browser to http://localhost:3000
2. Click the "Generate & Analyze Error" button
3. View the results:
   - Original error message
   - Complete stack trace
   - AI-generated explanation and fix suggestions

## API Endpoints

### POST /send-error

- Generates a sample runtime error
- Stores it in memory
- Sends error details to Gemini AI for analysis
- Returns JSON with error details and AI analysis

### GET /health

- Health check endpoint
- Returns server status and error count

## Project Structure

```
├── server.js              # Backend Express server
├── package.json           # Backend dependencies
├── .env.example          # Environment variables template
├── .env                  # Your actual environment variables
├── README.md             # This file
└── frontend/
    ├── package.json      # Frontend dependencies
    ├── public/
    │   └── index.html    # HTML template
    └── src/
        ├── index.js      # React entry point
        ├── App.js        # Main React component
        └── App.css       # Styling
```

## Sample Error

The application generates this sample error for analysis:

```javascript
{
  message: "TypeError: Cannot read property 'length' of undefined",
  stack: "TypeError: Cannot read property 'length' of undefined\n    at processArray (/app/utils/helper.js:15:23)\n    at main (/app/index.js:8:12)..."
}
```

## Troubleshooting

### Backend Issues

- Ensure your Gemini API key is correctly set in `.env`
- Check that port 5000 is available
- Verify all dependencies are installed with `npm install`

### Frontend Issues

- Ensure backend is running on port 5000
- Check that port 3000 is available
- Verify frontend dependencies with `cd frontend && npm install`

### CORS Issues

- The backend includes CORS middleware to allow frontend requests
- If you change ports, update the axios URL in `frontend/src/App.js`

## Customization

### Adding New Error Types

Edit the `sampleError` object in `server.js` to create different error scenarios.

### Modifying AI Prompts

Update the `prompt` variable in the `/send-error` endpoint to change how Gemini analyzes errors.

### Styling Changes

Modify `frontend/src/App.css` to customize the UI appearance.

## License

MIT License - feel free to use this code for learning and development purposes.
