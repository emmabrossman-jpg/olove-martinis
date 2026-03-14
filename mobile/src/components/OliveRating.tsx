import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface OliveRatingProps {
  rating: number;
  size?: number;
  interactive?: boolean;
  onRate?: (rating: number) => void;
}

export function OliveRating({ rating, size = 24, interactive = false, onRate }: OliveRatingProps) {
  const olives = [1, 2, 3, 4, 5];

  return (
    <View style={styles.container}>
      {olives.map((n) => {
        const filled = n <= rating;
        const olive = (
          <Text key={n} style={[styles.olive, { fontSize: size }]}>
            {filled ? '🫒' : '⚪'}
          </Text>
        );

        if (interactive && onRate) {
          return (
            <TouchableOpacity key={n} onPress={() => onRate(n)}>
              {olive}
            </TouchableOpacity>
          );
        }
        return olive;
      })}
    </View>
  );
}

export function OliveRatingDisplay({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <View style={styles.displayContainer}>
      <Text style={[styles.olive, { fontSize: size }]}>🫒</Text>
      <Text style={[styles.ratingText, { fontSize: size }]}>{rating.toFixed(1)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 4,
  },
  displayContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  olive: {
    fontSize: 24,
  },
  ratingText: {
    fontWeight: '600',
    color: '#2d5016',
  },
});
