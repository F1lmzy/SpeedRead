# SpeedRead

A Rapid Serial Visual Presentation (RSVP) speed reading app built with React Native and Expo.

## Features
*   **RSVP Display:** Words are flashed one by one in the center of the screen.
*   **Red Anchor Point:** The "Optimal Viewing Position" (OVP) of each word is colored red and fixed to the center pixel, minimizing eye movement.
*   **Variable Speed:** Adjustable WPM (Words Per Minute) from 100 to 1000.
*   **File Support:**
    *   Direct Text Paste
    *   EPUB (Text Extraction)
    *   PDF (Basic Text Extraction)

## Installation

1.  Clone the repository.
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the app:
    ```bash
    npx expo start
    ```
4.  Scan the QR code with the Expo Go app on your Android or iOS device.

## Known Issues (CLI Environment)
*   **PDF Parsing:** PDF parsing is done in pure JavaScript using `pdfjs-dist`. Since React Native lacks a full DOM, this is experimental and may fail on complex or image-heavy PDFs.
*   **EPUB Parsing:** Works best with standard, DRM-free EPUBs.

## Tech Stack
*   React Native (Expo Managed Workflow)
*   Expo Router
*   JSZip (EPUB handling)
*   PDF.js (PDF handling)
