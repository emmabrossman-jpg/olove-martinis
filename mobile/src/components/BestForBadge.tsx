import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme';

const badgeColors = [
  { bg: '#E8F0E0', text: '#4F7942' },
  { bg: '#FFF3D6', text: '#C8983E' },
  { bg: '#E0ECE8', text: '#3d6b5a' },
  { bg: '#EDEBE8', text: '#6B6560' },
  { bg: '#E5EDE0', text: '#556B2F' },
  { bg: '#EBE8E4', text: '#7A756E' },
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

interface BestForBadgeProps {
  name: string;
}

export function BestForBadge({ name }: BestForBadgeProps) {
  const colorSet = badgeColors[hashString(name) % badgeColors.length];

  return (
    <View style={[styles.badge, { backgroundColor: colorSet.bg }]}>
      <Text style={[styles.text, { color: colorSet.text }]}>{name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginRight: 6,
    marginBottom: 6,
  },
  text: {
    fontSize: 12,
    fontFamily: fonts.bodySemiBold,
    letterSpacing: 0.2,
  },
});
