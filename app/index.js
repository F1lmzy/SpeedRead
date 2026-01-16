import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, ActivityIndicator } from 'react-native';
import Slider from '@react-native-community/slider';
import { useState } from 'react';
import { useRSVP } from '../hooks/useRSVP';
import ReaderDisplay from '../components/ReaderDisplay';
import { FileLoader } from '../utils/FileLoader';

export default function App() {
  const [inputText, setInputText] = useState("Welcome to SpeedRead. Tap Paste or Open to begin.");
  const [isLoading, setIsLoading] = useState(false);
  
  // Use our custom RSVP engine hook
  const { 
    isPlaying, 
    togglePlay, 
    wpm, 
    setWpm, 
    currentWordParts, 
    progress, 
    seekTo, 
    totalWords,
    reset,
    hasText
  } = useRSVP(inputText, 300);

  // File Handlers
  const handlePaste = async () => {
    setIsLoading(true);
    const text = await FileLoader.getFromClipboard();
    if (text) {
      setInputText(text);
      reset();
    }
    setIsLoading(false);
  };

  const handleOpenFile = async () => {
    setIsLoading(true);
    const file = await FileLoader.pickFile();
    if (file) {
      const text = await FileLoader.parseFile(file);
      setInputText(text);
      reset();
    }
    setIsLoading(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.logo}>SpeedRead</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity onPress={handlePaste} style={styles.smallButton}>
            <Text style={styles.buttonText}>Paste</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleOpenFile} style={styles.smallButton}>
            <Text style={styles.buttonText}>Open</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Reader Area */}
      <TouchableOpacity 
        style={styles.readerArea} 
        onPress={togglePlay} 
        activeOpacity={1}
      >
        {isLoading ? (
          <ActivityIndicator size="large" color="#FF4444" />
        ) : (
          <ReaderDisplay 
            left={currentWordParts.left} 
            center={currentWordParts.center} 
            right={currentWordParts.right} 
          />
        )}
        
        {!isPlaying && hasText && !isLoading && (
          <Text style={styles.pausedText}>Tap to Play</Text>
        )}
      </TouchableOpacity>

      {/* Controls Footer */}
      <View style={styles.footer}>
        
        {/* Progress Bar */}
        <View style={styles.controlRow}>
          <Text style={styles.label}>Progress</Text>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={totalWords > 0 ? totalWords - 1 : 1}
            value={Math.floor(progress * totalWords)}
            onSlidingComplete={seekTo}
            minimumTrackTintColor="#FF4444"
            maximumTrackTintColor="#555"
            thumbTintColor="#FF4444"
          />
          <Text style={styles.value}>{Math.round(progress * 100)}%</Text>
        </View>

        {/* WPM Control */}
        <View style={styles.controlRow}>
          <Text style={styles.label}>Speed</Text>
          <Slider
            style={styles.slider}
            minimumValue={100}
            maximumValue={1000}
            step={10}
            value={wpm}
            onValueChange={setWpm}
            minimumTrackTintColor="#FF4444"
            maximumTrackTintColor="#555"
            thumbTintColor="#FF4444"
          />
          <Text style={styles.value}>{wpm} WPM</Text>
        </View>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000', // Deep black OLED friendly
    paddingTop: 30,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  logo: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  smallButton: {
    backgroundColor: '#333',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  readerArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pausedText: {
    color: '#666',
    marginTop: 20,
  },
  footer: {
    padding: 20,
    backgroundColor: '#111',
    borderTopWidth: 1,
    borderTopColor: '#222',
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  label: {
    color: '#888',
    width: 60,
    fontSize: 12,
  },
  slider: {
    flex: 1,
    height: 40,
    marginHorizontal: 10,
  },
  value: {
    color: '#fff',
    width: 60,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
});
