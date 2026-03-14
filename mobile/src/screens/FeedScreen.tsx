import React from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { getFeed } from '../api/client';
import { FeedItem } from '../types';
import { OliveRating } from '../components/OliveRating';
import { BestForBadge } from '../components/BestForBadge';

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = Math.floor((now - then) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function FeedCard({ item, onVenuePress }: { item: FeedItem; onVenuePress: (id: string) => void }) {
  return (
    <TouchableOpacity style={styles.card} onPress={() => onVenuePress(item.venueId)}>
      <View style={styles.cardHeader}>
        <Text style={styles.userName}>{item.user.name}</Text>
        <Text style={styles.timeAgo}>{timeAgo(item.createdAt)}</Text>
      </View>
      <Text style={styles.venueName}>{item.venue.name}</Text>
      <View style={styles.ratingRow}>
        {item.type === 'martini' ? (
          <Text style={styles.martiniName}>{item.martiniName}</Text>
        ) : (
          <Text style={styles.martiniName}>Venue Overall</Text>
        )}
        <OliveRating rating={item.oliveRating} size={18} />
      </View>
      {item.bestForTags && item.bestForTags.length > 0 && (
        <View style={styles.tagsRow}>
          {item.bestForTags.map((tag) => (
            <BestForBadge key={tag.id} name={tag.name} />
          ))}
        </View>
      )}
      {item.reviewText && <Text style={styles.review}>"{item.reviewText}"</Text>}
    </TouchableOpacity>
  );
}

export function FeedScreen({ navigation }: any) {
  const { data: feed, isLoading, refetch } = useQuery({
    queryKey: ['feed'],
    queryFn: () => getFeed(),
  });

  const handleVenuePress = (venueId: string) => {
    navigation.navigate('VenueDetail', { venueId });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>🫒 olove martinis</Text>
      <FlatList
        data={feed || []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <FeedCard item={item} onVenuePress={handleVenuePress} />
        )}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No ratings yet.</Text>
              <Text style={styles.emptySubtext}>Be the first to rate a martini!</Text>
            </View>
          ) : null
        }
      />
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
  list: {
    padding: 16,
    paddingTop: 0,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  userName: {
    fontWeight: '600',
    color: '#333',
    fontSize: 14,
  },
  timeAgo: {
    color: '#999',
    fontSize: 12,
  },
  venueName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2d5016',
    marginBottom: 6,
  },
  ratingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  martiniName: {
    fontSize: 14,
    color: '#555',
    fontStyle: 'italic',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 6,
  },
  review: {
    fontSize: 14,
    color: '#444',
    fontStyle: 'italic',
  },
  empty: {
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyText: {
    fontSize: 18,
    color: '#999',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#bbb',
    marginTop: 4,
  },
});
