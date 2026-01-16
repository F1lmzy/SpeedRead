import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const ReaderDisplay = ({ left, center, right, theme = 'dark' }) => {
  const isDark = theme === 'dark';
  
  const styles = StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      height: 200, // Fixed height for stability
      width: '100%',
    },
    textBase: {
      fontSize: 48, // Large readable font
      fontWeight: '500',
      color: isDark ? '#FFFFFF' : '#000000',
      fontFamily: 'Courier', // Monospace helps with alignment, though not strictly required for this layout
    },
    leftPane: {
      flex: 1,
      alignItems: 'flex-end',
      paddingRight: 1, // Tiny gap
    },
    centerPane: {
      width: 40, // Fixed width for the anchor character
      alignItems: 'center',
      justifyContent: 'center',
    },
    rightPane: {
      flex: 1,
      alignItems: 'flex-start',
      paddingLeft: 1,
    },
    anchorText: {
      color: '#FF4444', // Red highlight
      fontWeight: '700',
    }
  });

  return (
    <View style={styles.container}>
      {/* Left side: aligns right towards the center */}
      <View style={styles.leftPane}>
        <Text style={styles.textBase} numberOfLines={1}>{left}</Text>
      </View>

      {/* Center anchor: perfectly centered */}
      <View style={styles.centerPane}>
        <Text style={[styles.textBase, styles.anchorText]} numberOfLines={1}>{center}</Text>
      </View>

      {/* Right side: aligns left away from center */}
      <View style={styles.rightPane}>
        <Text style={styles.textBase} numberOfLines={1}>{right}</Text>
      </View>
      
      {/* Vertical Guides (Optional, for visual alignment debugging) */}
      <View style={{
        position: 'absolute',
        top: 20,
        bottom: 20,
        width: 2,
        backgroundColor: isDark ? '#333' : '#eee',
        zIndex: -1,
        left: '50%',
        marginLeft: -1
      }} />
      <View style={{
        position: 'absolute',
        left: 20,
        right: 20,
        height: 2,
        backgroundColor: isDark ? '#333' : '#eee',
        zIndex: -1,
        top: '50%',
        marginTop: -1
      }} />
    </View>
  );
};

export default ReaderDisplay;
