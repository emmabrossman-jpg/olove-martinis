import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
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
          <MaterialCommunityIcons
            key={n}
            name="fruit-citrus"
            size={size}
            color={filled ? colors.olive : colors.sage}
            style={{ opacity: filled ? 1 : 0.35 }}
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
      <MaterialCommunityIcons name="fruit-citrus" size={size} color={colors.olive} />
      <Text style={[styles.ratingText, { fontSize: size + 2 }]}>{rating.toFixed(1)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 4,
  },
  touchable: {
    padding: 4,
  },
  displayContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontFamily: fonts.heading,
    color: colors.olive,
  },
});
