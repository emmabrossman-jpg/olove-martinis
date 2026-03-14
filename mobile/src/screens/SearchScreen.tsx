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
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getVenues, getBestForTags, getMyWantToTry, addWantToTry, removeWantToTry } from '../api/client';
import { OliveRatingDisplay } from '../components/OliveRating';
import { BestForBadge } from '../components/BestForBadge';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StripedBackground } from '../components/StripedBackground';
import { colors, fonts } from '../theme';

export function SearchScreen({ navigation }: any) {
  const [search, setSearch] = useState('');
  const [minRating, setMinRating] = useState<number | undefined>();
  const [bestForFilter, setBestForFilter] = useState<string | undefined>();

  const queryClient = useQueryClient();

  const { data: tags } = useQuery({
    queryKey: ['bestForTags'],
    queryFn: getBestForTags,
  });

  const { data: venues, isLoading } = useQuery({
    queryKey: ['venues', search, minRating, bestForFilter],
    queryFn: () => getVenues({ search, minRating, bestFor: bestForFilter }),
  });

  const { data: wantToTryIds = [] } = useQuery({
    queryKey: ['myWantToTry'],
    queryFn: getMyWantToTry,
  });

  const toggleWantToTry = useMutation({
    mutationFn: async (venueId: string) => {
      if (wantToTryIds.includes(venueId)) {
        await removeWantToTry(venueId);
      } else {
        await addWantToTry(venueId);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myWantToTry'] });
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });

  const ratingOptions = [undefined, 3, 4, 5];

  return (
    <StripedBackground>
      <View style={styles.container}>
        <View style={styles.headerContainer}>
          <Text style={styles.header}>Discover</Text>
        </View>

        <TextInput
          style={styles.searchInput}
          placeholder="Search venues..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />

        <View style={styles.filterSection}>
          <Text style={styles.filterLabel}>MINIMUM RATING</Text>
          <View style={styles.filterRow}>
            {ratingOptions.map((r) => (
              <TouchableOpacity
                key={r ?? 'all'}
                style={[styles.filterChip, minRating === r && styles.filterChipActive]}
                onPress={() => setMinRating(r)}
              >
                <Text style={[styles.filterChipText, minRating === r && styles.filterChipTextActive]}>
                  {r ? `${r}+` : 'All'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.filterSection}>
          <Text style={styles.filterLabel}>BEST FOR</Text>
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
          <ActivityIndicator style={{ marginTop: 32 }} color={colors.olive} />
        ) : (
          <FlatList
            data={venues || []}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => {
              const isWanted = wantToTryIds.includes(item.id);
              return (
                <TouchableOpacity
                  style={styles.venueCard}
                  onPress={() => navigation.navigate('VenueDetail', { venueId: item.id })}
                  activeOpacity={0.7}
                >
                  <View style={styles.venueHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.venueName}>{item.name}</Text>
                      <Text style={styles.venueNeighborhood}><Ionicons name="location-sharp" size={12} color={colors.textLight} /> {item.neighborhood}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => toggleWantToTry.mutate(item.id)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Ionicons name={isWanted ? 'bookmark' : 'bookmark-outline'} size={22} color={colors.fern} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.venueStats}>
                    {item.avgVenueRating != null && (
                      <OliveRatingDisplay rating={item.avgVenueRating} size={16} />
                    )}
                    {item.ratingCount != null && item.ratingCount > 0 && (
                      <Text style={styles.ratingCount}>
                        {item.ratingCount} {item.ratingCount === 1 ? 'rating' : 'ratings'}
                      </Text>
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
              );
            }}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={styles.emptyText}>No venues found</Text>
              </View>
            }
          />
        )}
      </View>
    </StripedBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 12,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderBottomWidth: 2,
    borderBottomColor: colors.sage,
  },
  header: {
    fontSize: 28,
    fontFamily: fonts.heading,
    color: colors.olive,
    letterSpacing: 1,
  },
  searchInput: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    fontFamily: fonts.body,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 12,
    color: colors.textDark,
  },
  filterSection: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  filterLabel: {
    fontSize: 10,
    fontFamily: fonts.bodySemiBold,
    color: colors.textMuted,
    marginBottom: 6,
    letterSpacing: 1.5,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  filterChip: {
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  filterChipActive: {
    backgroundColor: colors.olive,
    borderColor: colors.olive,
  },
  filterChipText: {
    fontSize: 12,
    color: colors.textMedium,
    fontFamily: fonts.bodyMedium,
  },
  filterChipTextActive: {
    color: colors.white,
  },
  list: {
    padding: 16,
  },
  venueCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: colors.border,
  },
  venueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  venueName: {
    fontSize: 17,
    fontFamily: fonts.heading,
    color: colors.olive,
  },
  venueNeighborhood: {
    fontSize: 12,
    color: colors.textLight,
    fontFamily: fonts.body,
    marginTop: 3,
  },
  venueStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  ratingCount: {
    fontSize: 12,
    color: colors.textMuted,
    fontFamily: fonts.body,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 40,
  },
  emptyText: {
    fontSize: 16,
    color: colors.textMuted,
    fontFamily: fonts.body,
  },
});
