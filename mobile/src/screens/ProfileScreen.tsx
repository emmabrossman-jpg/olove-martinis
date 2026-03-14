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
import { FeedItem } from '../types';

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
    <View style={styles.container}>
      <View style={styles.profileHeader}>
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
          >
            <View style={styles.ratingHeader}>
              <Text style={styles.venueName}>{item.venue.name}</Text>
              <Text style={styles.date}>{formatDate(item.createdAt)}</Text>
            </View>
            <View style={styles.ratingRow}>
              <Text style={styles.ratingType}>
                {item.type === 'martini' ? item.martiniName : 'Venue Overall'}
              </Text>
              <OliveRating rating={item.oliveRating} size={16} />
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
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fafaf5',
  },
  profileHeader: {
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
  },
  name: {
    fontSize: 28,
    fontWeight: '700',
    color: '#2d5016',
  },
  stats: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  list: {
    padding: 16,
    paddingTop: 0,
  },
  ratingCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  ratingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  venueName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2d5016',
  },
  date: {
    fontSize: 12,
    color: '#999',
  },
  ratingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ratingType: {
    fontSize: 13,
    color: '#555',
    fontStyle: 'italic',
  },
  review: {
    fontSize: 13,
    color: '#444',
    fontStyle: 'italic',
    marginTop: 6,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 40,
  },
  emptyText: {
    color: '#999',
    fontSize: 16,
  },
  logoutBtn: {
    margin: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  logoutText: {
    color: '#c41200',
    fontWeight: '600',
    fontSize: 16,
  },
});
