# Explorer Project Export - Explainer

This directory contains the extracted modules for the **EU AI Act Explorer** and **GDPR Explorer**, along with their dependencies and data extraction scripts.

## Directory Structure

- `src/components/`: React components for the browser interfaces.
  - `EUAIActBrowser.jsx`: The main interface for browsing the EU AI Act.
  - `GDPRBrowser.jsx`: The main interface for browsing the GDPR.
  - `AISummaryPanel.jsx`, `HighlightsSidebar.jsx`, etc.: Supporting UI modules.
- `src/data/`: Parsed regulation contents and index files.
  - `euAIAct*.js`: Articles, Recitals, Annexes, and indexing logic for the AI Act.
  - `gdpr*.js`: Articles and Recitals for the GDPR.
  - `iappGlossary.js`: Common privacy and AI terminology glossary.
- `src/services/` & `src/contexts/`: The "Engine" for annotations, offline storage, and data fetching.
  - `firestoreService.js`: Handles communication with Firebase for articles and user annotations.
  - `offlineService.js`: Provides IndexedDB-based offline storage and sync logic.
  - `AuthContext.jsx`: Manages user authentication state.
- `src/firebase.js`: Firebase configuration.
- `scripts/`: Python utility scripts for scraping and parsing regulation data.

## Key Features

1. **Cross-Linking**: The explorer modules support cross-linking between items (e.g., Article mentioning a Recital). Uses `CrossLinkExtension.jsx`.
2. **Annotations System**: Highlighting, note-taking, and bookmarking are built-in, syncing with Firestore via the services.
3. **Offline First**: The project uses `offlineService` to allow users to continue reading and annotating even without an internet connection.
4. **IAPP Glossary Integration**: Semantic terms from the IAPP glossary are automatically highlighted for quick definitions.

## How to Integrate

1. **Firebase Setup**: Update `src/firebase.js` with your new project's Firebase config.
2. **Dependencies**: Ensure the following tailwind-friendly dependencies are installed:
   - `lucide-react` (icons)
   - `framer-motion` (animations)
   - `firebase` (data)
3. **Usage**: Import the browsers into your main application:
   ```jsx
   import EUAIActBrowser from './components/EUAIActBrowser';
   import GDPRBrowser from './components/GDPRBrowser';
   ```

Built for the Braoder Explorer Project.
