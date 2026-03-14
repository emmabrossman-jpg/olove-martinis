import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface BestForBadgeProps {
  name: string;
}

export function BestForBadge({ name }: BestForBadgeProps) {
  return (
    <View style={styles.badge}>
      <Text style={styles.text}>{name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 4,
  },
  text: {
    fontSize: 12,
    color: '#2d5016',
    fontWeight: '500',
  },
});
