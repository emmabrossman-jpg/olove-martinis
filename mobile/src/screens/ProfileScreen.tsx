import React from 'react';
import {
  View,
  Text,
  SectionList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { getMyRatings, getMyWantToTryDetailed, WantToTryItem } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { OliveRating } from '../components/OliveRating';
import { Ionicons } from '@expo/vector-icons';
import { StripedBackground } from '../components/StripedBackground';
import { FeedItem } from '../types';
import { colors, fonts, spacing } from '../theme';

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ProfileScreen({ navigation }: any) {
  const { user, logout } = useAuth();

  const { data: ratings } = useQuery({
    queryKey: ['myRatings'],
    queryFn: getMyRatings,
  });

  const { data: wantToTry } = useQuery({
    queryKey: ['myWantToTryDetailed'],
    queryFn: getMyWantToTryDetailed,
  });

  // Sort ratings by olive rating descending
  const sortedRatings = React.useMemo(() => {
    if (!ratings) return [];
    return [...ratings].sort((a, b) => (b.oliveRating || 0) - (a.oliveRating || 0));
  }, [ratings]);

  const sections = [
    {
      key: 'beenThere',
      title: `Been There (${sortedRatings.length})`,
      data: sortedRatings,
    },
    {
      key: 'wantToTry',
      title: `Want to Try (${wantToTry?.length || 0})`,
      data: wantToTry || [],
    },
  ];

  const renderItem = ({ item, section }: any) => {
    if (section.key === 'beenThere') {
      const rating = item as FeedItem;
      return (
        <TouchableOpacity
          style={styles.ratingCard}
          onPress={() => navigation.navigate('VenueDetail', { venueId: rating.venueId })}
          activeOpacity={0.7}
        >
          <View style={styles.ratingHeader}>
            <Text style={styles.venueName}>{rating.venue?.name || 'Unknown venue'}</Text>
            {rating.oliveRating != null && <OliveRating rating={rating.oliveRating} size={14} />}
          </View>
          <View style={styles.ratingMeta}>
            <Text style={styles.ratingType}>
              {rating.type === 'martini' ? `Martini: ${rating.martiniName}` : 'Venue Overall'}
            </Text>
            <Text style={styles.date}>{formatDate(rating.createdAt)}</Text>
          </View>
          {rating.reviewText && <Text style={styles.review}>"{rating.reviewText}"</Text>}
        </TouchableOpacity>
      );
    }

    // Want to try item
    const wttItem = item as WantToTryItem;
    const venue = wttItem?.venue;
    return (
      <TouchableOpacity
        style={styles.wantToTryCard}
        onPress={() => navigation.navigate('VenueDetail', { venueId: wttItem.venueId })}
        activeOpacity={0.7}
      >
        <View style={styles.wttRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.venueName}>{venue?.name || 'Unknown venue'}</Text>
            {venue?.neighborhood ? (
              <Text style={styles.wttNeighborhood}>
                <Ionicons name="location-sharp" size={12} color={colors.textLight} /> {venue.neighborhood}
              </Text>
            ) : null}
          </View>
          <Ionicons name="bookmark" size={20} color={colors.fern} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <StripedBackground>
      <View style={styles.container}>
        <SectionList
          sections={sections}
          keyExtractor={(item: any, index: number) => `${item.venueId || item.id}-${index}`}
          renderItem={renderItem}
          renderSectionHeader={({ section }) => (
            <Text style={styles.sectionTitle}>{section.title}</Text>
          )}
          ListHeaderComponent={
            <View style={styles.profileHeader}>
              <View style={styles.avatarLarge}>
                <Text style={styles.avatarText}>{user?.name?.charAt(0).toUpperCase()}</Text>
              </View>
              <Text style={styles.name}>{user?.name}</Text>
              <Text style={styles.stats}>
                {sortedRatings.length} rated  ·  {wantToTry?.length || 0} want to try
              </Text>
            </View>
          }
          ListFooterComponent={
            <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
              <Text style={styles.logoutText}>Log Out</Text>
            </TouchableOpacity>
          }
          renderSectionFooter={({ section }) => {
            if (section.key === 'beenThere' && sortedRatings.length === 0) {
              return (
                <View style={styles.empty}>
                  <Text style={styles.emptyText}>No ratings yet</Text>
                </View>
              );
            }
            if (section.key === 'wantToTry' && (!wantToTry || wantToTry.length === 0)) {
              return (
                <View style={styles.empty}>
                  <Text style={styles.emptyText}>No saved spots yet</Text>
                </View>
              );
            }
            return null;
          }}
          contentContainerStyle={styles.list}
          stickySectionHeadersEnabled={false}
        />
      </View>
    </StripedBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileHeader: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderBottomWidth: 2,
    borderBottomColor: colors.sage,
  },
  avatarLarge: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.stripeGreen,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.sage,
    marginBottom: 10,
  },
  avatarText: {
    fontSize: 28,
    fontFamily: fonts.heading,
    color: colors.olive,
  },
  name: {
    fontSize: 32,
    fontFamily: fonts.headingItalic,
    color: colors.olive,
  },
  stats: {
    fontSize: 14,
    color: colors.textLight,
    fontFamily: fonts.body,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: fonts.headingRegular,
    color: colors.olive,
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.sectionGap,
    paddingBottom: 8,
  },
  list: { paddingBottom: 32 },
  ratingCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 14,
    padding: spacing.cardPadding,
    marginBottom: spacing.cardGap,
    marginHorizontal: spacing.screenPadding,
    borderWidth: 2,
    borderColor: colors.border,
  },
  ratingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  venueName: { fontSize: 18, fontFamily: fonts.headingRegular, color: colors.olive },
  ratingMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ratingType: { fontSize: 13, color: colors.fern, fontFamily: fonts.bodyMedium },
  date: { fontSize: 12, color: colors.textMuted, fontFamily: fonts.body },
  review: {
    fontSize: 13,
    color: colors.textMedium,
    fontFamily: fonts.body,
    fontStyle: 'italic',
    marginTop: 8,
  },
  wantToTryCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 14,
    padding: spacing.cardPadding,
    marginBottom: spacing.cardGap,
    marginHorizontal: spacing.screenPadding,
    borderWidth: 2,
    borderColor: colors.sage,
    borderStyle: 'dashed' as any,
  },
  wttRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wttNeighborhood: {
    fontSize: 13,
    color: colors.textLight,
    fontFamily: fonts.body,
    opacity: 0.6,
    marginTop: 2,
  },
  empty: { alignItems: 'center', paddingTop: 20, paddingBottom: 10 },
  emptyText: { color: colors.textMuted, fontSize: 14, fontFamily: fonts.body },
  logoutBtn: {
    margin: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  logoutText: { color: colors.coral, fontFamily: fonts.bodySemiBold, fontSize: 16 },
});
