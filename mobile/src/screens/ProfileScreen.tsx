import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { getMyRatings } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { OliveRating } from '../components/OliveRating';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StripedBackground } from '../components/StripedBackground';
import { FeedItem } from '../types';
import { colors, fonts } from '../theme';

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

  return (
    <StripedBackground>
      <View style={styles.container}>
        <View style={styles.profileHeader}>
          <View style={styles.avatarLarge}>
            <Text style={styles.avatarText}>{user?.name?.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.stats}>
            {ratings?.length || 0} rating{ratings?.length !== 1 ? 's' : ''}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>My Ratings</Text>

        <FlatList
          data={ratings || []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }: { item: FeedItem }) => (
            <TouchableOpacity
              style={styles.ratingCard}
              onPress={() => navigation.navigate('VenueDetail', { venueId: item.venueId })}
              activeOpacity={0.7}
            >
              <View style={styles.ratingHeader}>
                <Text style={styles.venueName}>{item.venue.name}</Text>
                <Text style={styles.date}>{formatDate(item.createdAt)}</Text>
              </View>
              <View style={styles.ratingRow}>
                <Text style={styles.ratingType}>
                  {item.type === 'martini' ? `Martini: ${item.martiniName}` : 'Venue Overall'}
                </Text>
                {item.oliveRating != null && <OliveRating rating={item.oliveRating} size={14} />}
              </View>
              {item.reviewText && <Text style={styles.review}>"{item.reviewText}"</Text>}
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No ratings yet</Text>
            </View>
          }
        />

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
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
    fontSize: 26,
    fontFamily: fonts.heading,
    color: colors.olive,
  },
  stats: {
    fontSize: 14,
    color: colors.textLight,
    fontFamily: fonts.bodyMedium,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: fonts.heading,
    color: colors.olive,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 8,
  },
  list: { padding: 16, paddingTop: 0 },
  ratingCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: colors.border,
  },
  ratingHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  venueName: { fontSize: 16, fontFamily: fonts.heading, color: colors.olive },
  date: { fontSize: 12, color: colors.textMuted, fontFamily: fonts.body },
  ratingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ratingType: { fontSize: 13, color: colors.fern, fontFamily: fonts.bodyMedium },
  review: { fontSize: 13, color: colors.textMedium, fontFamily: fonts.body, fontStyle: 'italic', marginTop: 8 },
  empty: { alignItems: 'center', paddingTop: 40 },
  emptyText: { color: colors.textMuted, fontSize: 16, fontFamily: fonts.body },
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
