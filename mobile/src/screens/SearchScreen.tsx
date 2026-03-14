import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { getVenues, getBestForTags } from '../api/client';
import { OliveRatingDisplay } from '../components/OliveRating';
import { BestForBadge } from '../components/BestForBadge';

export function SearchScreen({ navigation }: any) {
  const [search, setSearch] = useState('');
  const [minRating, setMinRating] = useState<number | undefined>();
  const [bestForFilter, setBestForFilter] = useState<string | undefined>();

  const { data: tags } = useQuery({
    queryKey: ['bestForTags'],
    queryFn: getBestForTags,
  });

  const { data: venues, isLoading } = useQuery({
    queryKey: ['venues', search, minRating, bestForFilter],
    queryFn: () => getVenues({ search, minRating, bestFor: bestForFilter }),
  });

  const ratingOptions = [undefined, 3, 4, 5];

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Search</Text>

      <TextInput
        style={styles.searchInput}
        placeholder="Search venues..."
        placeholderTextColor="#999"
        value={search}
        onChangeText={setSearch}
      />

      {/* Rating filter */}
      <View style={styles.filterSection}>
        <Text style={styles.filterLabel}>Min Rating</Text>
        <View style={styles.filterRow}>
          {ratingOptions.map((r) => (
            <TouchableOpacity
              key={r ?? 'all'}
              style={[styles.filterChip, minRating === r && styles.filterChipActive]}
              onPress={() => setMinRating(r)}
            >
              <Text style={[styles.filterChipText, minRating === r && styles.filterChipTextActive]}>
                {r ? `${r}+ 🫒` : 'All'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Best For filter */}
      <View style={styles.filterSection}>
        <Text style={styles.filterLabel}>Best For</Text>
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterChip, !bestForFilter && styles.filterChipActive]}
            onPress={() => setBestForFilter(undefined)}
          >
            <Text style={[styles.filterChipText, !bestForFilter && styles.filterChipTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          {(tags || []).map((tag) => (
            <TouchableOpacity
              key={tag.id}
              style={[styles.filterChip, bestForFilter === tag.id && styles.filterChipActive]}
              onPress={() => setBestForFilter(bestForFilter === tag.id ? undefined : tag.id)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  bestForFilter === tag.id && styles.filterChipTextActive,
                ]}
              >
                {tag.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: 32 }} color="#2d5016" />
      ) : (
        <FlatList
          data={venues || []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.venueCard}
              onPress={() => navigation.navigate('VenueDetail', { venueId: item.id })}
            >
              <View style={styles.venueHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.venueName}>{item.name}</Text>
                  <Text style={styles.venueNeighborhood}>{item.neighborhood}</Text>
                </View>
                {item.avgVenueRating && (
                  <OliveRatingDisplay rating={item.avgVenueRating} />
                )}
              </View>
              {item.bestForTags && item.bestForTags.length > 0 && (
                <View style={styles.tagsRow}>
                  {item.bestForTags.slice(0, 3).map((tag) => (
                    <BestForBadge key={tag.id} name={tag.name} />
                  ))}
                </View>
              )}
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No venues found</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fafaf5',
  },
  header: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2d5016',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 12,
  },
  searchInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    color: '#333',
  },
  filterSection: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
    marginBottom: 6,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  filterChip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterChipActive: {
    backgroundColor: '#2d5016',
    borderColor: '#2d5016',
  },
  filterChipText: {
    fontSize: 13,
    color: '#555',
  },
  filterChipTextActive: {
    color: '#fff',
  },
  list: {
    padding: 16,
  },
  venueCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  venueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  venueName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2d5016',
  },
  venueNeighborhood: {
    fontSize: 13,
    color: '#888',
    marginTop: 2,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
});
