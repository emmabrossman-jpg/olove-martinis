import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors } from '../theme';

interface StripedBackgroundProps {
  children: React.ReactNode;
}

export function StripedBackground({ children }: StripedBackgroundProps) {
  const stripes = Array.from({ length: 30 }, (_, i) => i);

  return (
    <View style={styles.container}>
      <View style={styles.stripes}>
        {stripes.map((i) => (
          <View
            key={i}
            style={[
              styles.stripe,
              { backgroundColor: i % 2 === 0 ? colors.stripeCream : colors.stripeGreen },
            ]}
          />
        ))}
      </View>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  stripes: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  stripe: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
