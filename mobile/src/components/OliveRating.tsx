import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '../theme';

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
          <Ionicons
            key={n}
            name="ellipse"
            size={size * 0.75}
            color={filled ? colors.olive : colors.border}
          />
        );

        if (interactive && onRate) {
          return (
            <TouchableOpacity key={n} onPress={() => onRate(n)} style={styles.touchable}>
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
      <Ionicons name="ellipse" size={size * 0.75} color={colors.olive} />
      <Text style={[styles.ratingText, { fontSize: size + 2 }]}>{rating.toFixed(1)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  touchable: {
    padding: 4,
  },
  displayContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  ratingText: {
    fontFamily: fonts.heading,
    color: colors.olive,
  },
});
