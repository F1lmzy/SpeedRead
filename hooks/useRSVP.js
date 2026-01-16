import { useState, useEffect, useRef, useCallback } from 'react';

// RSVP (Rapid Serial Visual Presentation) Engine Hook
export const useRSVP = (initialText = '', initialWpm = 300) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [wpm, setWpm] = useState(initialWpm);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [words, setWords] = useState([]);
  
  // Current word state
  const [currentWord, setCurrentWord] = useState('');
  const [leftPart, setLeftPart] = useState('');
  const [centerChar, setCenterChar] = useState('');
  const [rightPart, setRightPart] = useState('');

  const timerRef = useRef(null);

  // Split text into words on mount or text change
  useEffect(() => {
    if (initialText) {
      // Basic split by whitespace
      // We keep the punctuation attached to the word for now
      const splitWords = initialText.trim().split(/\s+/).filter(w => w.length > 0);
      setWords(splitWords);
      setCurrentIndex(0);
    } else {
      setWords([]);
      setCurrentIndex(0);
    }
  }, [initialText]);

  // Optimal Viewing Position (OVP) Logic
  // This determines which letter should be the anchor (colored red)
  const calculateOVP = (word) => {
    if (!word) return { left: '', center: '', right: '' };
    
    const len = word.length;
    let pivotIndex = 0;

    // Standard RSVP algorithm approximation
    if (len === 1) pivotIndex = 0;
    else if (len >= 2 && len <= 5) pivotIndex = 1; // 2nd letter
    else if (len >= 6 && len <= 9) pivotIndex = 2; // 3rd letter
    else if (len >= 10 && len <= 13) pivotIndex = 3; // 4th letter
    else pivotIndex = 4; // 5th letter

    // Ensure pivot is within bounds
    if (pivotIndex >= len) pivotIndex = len - 1;

    return {
      left: word.substring(0, pivotIndex),
      center: word[pivotIndex],
      right: word.substring(pivotIndex + 1)
    };
  };

  // Update displayed word parts whenever currentIndex or words change
  useEffect(() => {
    if (words.length > 0 && currentIndex < words.length) {
      const word = words[currentIndex];
      setCurrentWord(word);
      const parts = calculateOVP(word);
      setLeftPart(parts.left);
      setCenterChar(parts.center);
      setRightPart(parts.right);
    } else {
      setCurrentWord('');
      setLeftPart('');
      setCenterChar('');
      setRightPart('');
    }
  }, [currentIndex, words]);

  // Main Timing Loop
  useEffect(() => {
    if (isPlaying && words.length > 0 && currentIndex < words.length) {
      // Calculate delay based on WPM
      // Base delay in ms = 60000 / WPM
      let delay = 60000 / wpm;

      // Optional: Punctuation Pauses for better flow
      const currentWordStr = words[currentIndex];
      const lastChar = currentWordStr.slice(-1);
      
      if (['.', '!', '?'].includes(lastChar)) {
        delay *= 2.2; // Pause for sentence end
      } else if ([',', ';', ':'].includes(lastChar)) {
        delay *= 1.5; // Pause for clause end
      } else if (currentWordStr.length > 8) {
        delay *= 1.2; // Slight pause for long words
      }

      timerRef.current = setTimeout(() => {
        setCurrentIndex(prev => {
          if (prev + 1 >= words.length) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, delay);
    }

    return () => clearTimeout(timerRef.current);
  }, [isPlaying, currentIndex, words, wpm]);

  const togglePlay = useCallback(() => {
    setIsPlaying(prev => !prev);
  }, []);

  const seekTo = useCallback((index) => {
    if (index >= 0 && index < words.length) {
      setCurrentIndex(index);
    }
  }, [words.length]);

  const reset = useCallback(() => {
    setIsPlaying(false);
    setCurrentIndex(0);
  }, []);

  return {
    isPlaying,
    togglePlay,
    wpm,
    setWpm,
    currentIndex,
    totalWords: words.length,
    progress: words.length > 0 ? currentIndex / words.length : 0,
    currentWordParts: { left: leftPart, center: centerChar, right: rightPart },
    seekTo,
    reset,
    hasText: words.length > 0
  };
};
