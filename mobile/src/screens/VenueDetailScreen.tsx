import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { getVenue } from '../api/client';
import { OliveRating, OliveRatingDisplay } from '../components/OliveRating';
import { BestForBadge } from '../components/BestForBadge';

export function VenueDetailScreen({ route }: any) {
  const { venueId } = route.params;

  const { data: venue, isLoading } = useQuery({
    queryKey: ['venue', venueId],
    queryFn: () => getVenue(venueId),
  });

  const handleBookResy = () => {
    if (venue?.resyUrl) {
      Linking.openURL(venue.resyUrl);
    }
  };

  if (isLoading || !venue) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2d5016" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.name}>{venue.name}</Text>
      <Text style={styles.neighborhood}>{venue.neighborhood}</Text>
      {venue.address && <Text style={styles.address}>{venue.address}</Text>}

      {/* Ratings Summary */}
      <View style={styles.ratingsRow}>
        {venue.avgVenueRating != null && (
          <View style={styles.ratingBox}>
            <Text style={styles.ratingLabel}>Venue</Text>
            <OliveRatingDisplay rating={venue.avgVenueRating} size={20} />
          </View>
        )}
        {venue.avgMartiniRating != null && (
          <View style={styles.ratingBox}>
            <Text style={styles.ratingLabel}>Martinis</Text>
            <OliveRatingDisplay rating={venue.avgMartiniRating} size={20} />
          </View>
        )}
      </View>

      {/* Best For Tags */}
      {venue.bestForTags && venue.bestForTags.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Best For</Text>
          <View style={styles.tagsRow}>
            {venue.bestForTags.map((tag) => (
              <BestForBadge key={tag.id} name={tag.name} />
            ))}
          </View>
        </View>
      )}

      {/* Book on Resy */}
      {venue.resyUrl && (
        <TouchableOpacity style={styles.resyButton} onPress={handleBookResy}>
          <Text style={styles.resyButtonText}>Book on Resy</Text>
        </TouchableOpacity>
      )}

      {/* Recent Ratings - placeholder, populated from venue detail endpoint */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Ratings</Text>
        <Text style={styles.placeholder}>Ratings will appear here</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fafaf5',
  },
  content: {
    padding: 16,
    paddingTop: 60,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fafaf5',
  },
  name: {
    fontSize: 28,
    fontWeight: '700',
    color: '#2d5016',
  },
  neighborhood: {
    fontSize: 16,
    color: '#666',
    marginTop: 4,
  },
  address: {
    fontSize: 14,
    color: '#888',
    marginTop: 2,
  },
  ratingsRow: {
    flexDirection: 'row',
    gap: 24,
    marginTop: 20,
  },
  ratingBox: {
    alignItems: 'center',
  },
  ratingLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#888',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  resyButton: {
    backgroundColor: '#c41200',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  resyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  placeholder: {
    color: '#bbb',
    fontStyle: 'italic',
  },
});
