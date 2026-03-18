import React, { useState, useMemo } from 'react';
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
import { colors, fonts, spacing } from '../theme';

export function SearchScreen({ navigation }: any) {
  const [search, setSearch] = useState('');
  const [minRating, setMinRating] = useState<number | undefined>();
  const [bestForFilter, setBestForFilter] = useState<string | undefined>();
  const [sortBy, setSortBy] = useState<'topRated' | 'mostReviewed' | 'newest'>('topRated');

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

  const sortedVenues = useMemo(() => {
    if (!venues) return [];
    const list = [...venues];
    switch (sortBy) {
      case 'topRated':
        return list.sort((a, b) => {
          const aRating = a.avgVenueRating ?? a.avgMartiniRating ?? 0;
          const bRating = b.avgVenueRating ?? b.avgMartiniRating ?? 0;
          return bRating - aRating;
        });
      case 'mostReviewed':
        return list.sort((a, b) => (b.ratingCount || 0) - (a.ratingCount || 0));
      case 'newest':
        return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      default:
        return list;
    }
  }, [venues, sortBy]);

  const ratingOptions = [undefined, 3, 4, 5];
  const sortOptions: { key: typeof sortBy; label: string }[] = [
    { key: 'topRated', label: 'Top Rated' },
    { key: 'mostReviewed', label: 'Most Reviewed' },
    { key: 'newest', label: 'Newest' },
  ];

  const listHeader = (
    <>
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

      <View style={styles.filterSection}>
        <Text style={styles.filterLabel}>SORT BY</Text>
        <View style={styles.filterRow}>
          {sortOptions.map((opt) => (
            <TouchableOpacity
              key={opt.key}
              style={[styles.filterChip, sortBy === opt.key && styles.filterChipActive]}
              onPress={() => setSortBy(opt.key)}
            >
              <Text style={[styles.filterChipText, sortBy === opt.key && styles.filterChipTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {isLoading && (
        <ActivityIndicator style={{ marginTop: 32 }} color={colors.olive} />
      )}
    </>
  );

  return (
    <StripedBackground>
      <View style={styles.container}>
        <View style={styles.headerContainer}>
          <Text style={styles.header}>Discover</Text>
        </View>

        <FlatList
          data={isLoading ? [] : sortedVenues}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={listHeader}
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
                  {(item.avgVenueRating != null || item.avgMartiniRating != null) ? (
                    <>
                      <OliveRatingDisplay rating={item.avgVenueRating ?? item.avgMartiniRating!} size={16} />
                      <Text style={styles.ratingCount}>
                        {item.ratingCount || 0} {(item.ratingCount || 0) === 1 ? 'rating' : 'ratings'}
                      </Text>
                    </>
                  ) : (
                    <Text style={styles.notRated}>Not rated yet</Text>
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
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            !isLoading ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>No venues found</Text>
              </View>
            ) : null
          }
        />
      </View>
    </StripedBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    paddingHorizontal: spacing.screenPadding,
    paddingTop: 60,
    paddingBottom: 12,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderBottomWidth: 2,
    borderBottomColor: colors.sage,
  },
  header: {
    fontSize: 32,
    fontFamily: fonts.headingItalic,
    color: colors.olive,
  },
  searchInput: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    fontFamily: fonts.body,
    marginHorizontal: spacing.screenPadding,
    marginTop: 16,
    marginBottom: 12,
    color: colors.textDark,
  },
  filterSection: {
    paddingHorizontal: spacing.screenPadding,
    marginBottom: 8,
  },
  filterLabel: {
    fontSize: 11,
    fontFamily: fonts.bodyMedium,
    color: colors.olive,
    marginBottom: 6,
    letterSpacing: 1.5,
    textTransform: 'uppercase' as any,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: spacing.chipHorizontal,
    paddingVertical: spacing.chipVertical,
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
    padding: spacing.screenPadding,
  },
  venueCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    padding: spacing.cardPadding,
    marginBottom: spacing.cardGap,
    borderWidth: 2,
    borderColor: colors.border,
  },
  venueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  venueName: {
    fontSize: 18,
    fontFamily: fonts.headingRegular,
    color: colors.olive,
  },
  venueNeighborhood: {
    fontSize: 13,
    color: colors.textLight,
    fontFamily: fonts.body,
    opacity: 0.6,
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
  notRated: {
    fontSize: 13,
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
