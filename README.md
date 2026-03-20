# SleepAI — Frontend

A chat-based web interface for the sleep disorder prediction system. Styled after ChatGPT, it communicates with the [SleepAI Flask API](https://github.com/ViniciusCastellani/sleep-disorder-prediction-api) to return predictions of **Insomnia**, **Sleep Apnea**, or **No Disorder**.

---

## Features

- Real-time chat with the prediction API
- Supports input in **Portuguese** and **English**
- Clickable suggestion cards with ready-to-use examples
- Results displayed with diagnosis, model confidence bar and extracted fields
- Animated typing indicator while waiting for a response
- Consultation history in the sidebar
- Responsive layout (mobile and desktop)
- Zero external dependencies — pure HTML, CSS and JS

---

## Prerequisites

- The [SleepAI Flask API](https://github.com/ViniciusCastellani/sleep-disorder-prediction-api) running locally
- A modern browser (Chrome, Firefox, Edge, Safari)
- No additional installation required

---

## Getting Started

### 1. Start the Flask API

In the backend repository:

```bash
python main.py
```

The API will be available at `http://127.0.0.1:5000`.

### 2. Open the frontend

Simply open `index.html` directly in your browser:

```bash
# Linux / macOS
open index.html

# Or drag the file into your browser
```

### 3. Make a query

Type your health profile in natural language and press **Enter** or click the send button. Examples:

```
I am a 35-year-old male doctor. I sleep 7.5 hours per night, sleep quality 8.
I exercise 45 minutes daily and walk 8000 steps. Stress level 6.
I am overweight. Blood pressure 128/85, heart rate 72 bpm.
```

```
I am a 28-year-old female teacher. I sleep 8 hours, quality 9.
I exercise 60 minutes, 12000 steps. Stress 3. Normal BMI.
Blood pressure 110/70, heart rate 65 bpm.
```

---

## File Structure

```
sleep-disorder-frontend/
├── index.html   # Page structure (sidebar, chat, input)
├── style.css    # Styles, dark theme and animations
├── app.js       # Chat logic, API calls and rendering
└── README.md
```

### index.html

Defines the full interface structure:

- **Sidebar** — logo, new chat button and session history
- **Empty state** — initial screen with 4 clickable suggestion cards
- **Chat container** — area where messages appear
- **Input area** — auto-resizing textarea with send button

### style.css

Dark theme with centralized CSS variables. Highlights:

- Color palette based on `#0c0c0f` with purple `#7c6aff` as accent
- Primary fonts: **Sora** (body) + **Space Mono** (code and labels)
- Message entry animations and animated confidence bar
- Responsive layout with breakpoint at 680px

### app.js

All application logic in vanilla JavaScript, split into 10 sections:

| Section | Responsibility |
|---------|---------------|
| Configuration | Sets the `API_URL` |
| DOM | References to HTML elements |
| State | Controls `isLoading` flag |
| Auto-resize | Expands textarea as the user types |
| `sendMessage()` | Main flow: send input and handle response |
| Rendering | Creates chat message bubbles |
| Result | Builds success cards and missing fields view |
| Sidebar | History list and new chat button |
| Suggestions | Handles suggestion card clicks |
| Utilities | `scrollToBottom()` and `escapeHtml()` |

---

## API Configuration

The API base URL is defined at the top of `app.js`:

```javascript
const API_URL = "http://127.0.0.1:5000";
```

Change this value if the API is running on a different address or port:

```javascript
// Local network access
const API_URL = "http://192.168.0.8:5000";

// Production
const API_URL = "https://your-api.com";
```

---

## API Response Handling

The frontend handles two types of response:

### Complete diagnosis (`status: "success"`)

Displays a result card with:
- Disorder name highlighted in a severity color (green / yellow / red)
- Animated confidence bar with percentage
- Model used (Decision Tree or Neural Network)
- All fields extracted by Gemini AI

### Incomplete data (`status: "incomplete"`)

Shows which fields are still missing and prompts the user to provide the remaining information.

---

## Troubleshooting

**Frontend cannot connect to the API**
- Make sure the Flask server is running: `python main.py`
- Confirm the `API_URL` in `app.js` matches the API address
- Ensure CORS is enabled on the backend (the project uses `flask-cors`)

**Page opens but nothing shows**
- Open the browser console (F12) and check for errors
- Make sure all three files (`index.html`, `style.css`, `app.js`) are in the same folder

**Fonts not loading**
- The project uses Google Fonts via CDN — an internet connection is required
- Without internet, the browser will fall back to system fonts

---

## Related Repository

This repository contains the **frontend only**. The prediction API lives in a separate repository:

- **Backend**: [sleep-disorder-prediction-api](https://github.com/ViniciusCastellani/sleep-disorder-prediction-api)
- **Backend stack**: Python, Flask, scikit-learn, Google Gemini AI, MariaDB