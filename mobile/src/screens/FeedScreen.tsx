import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Linking,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { getFeed, getSuggestion, addWantToTry, SuggestResult } from '../api/client';
import { FeedItem } from '../types';
import { OliveRating, OliveRatingDisplay } from '../components/OliveRating';
import { BestForBadge } from '../components/BestForBadge';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { StripedBackground } from '../components/StripedBackground';
import { colors, fonts, spacing } from '../theme';

const LOADING_MESSAGES = [
  'Shaking something up...',
  'Consulting the olive oracle...',
  'Finding your perfect martini...',
  'One moment, stirring not shaking...',
];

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
  if (item.type === 'wantToTry') {
    return (
      <TouchableOpacity
        style={styles.wantToTryCard}
        onPress={() => onVenuePress(item.venueId)}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{item.user.name.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{item.user.name}</Text>
            <Text style={styles.timeAgo}>{timeAgo(item.createdAt)}</Text>
          </View>
          <Ionicons name="bookmark" size={20} color={colors.fern} />
        </View>
        <Text style={styles.wantToTryLabel}>wants to try</Text>
        <Text style={styles.venueName}>{item.venue.name}</Text>
        {item.venue.neighborhood ? (
          <Text style={styles.wantToTryNeighborhood}><Ionicons name="location-sharp" size={12} color={colors.textLight} /> {item.venue.neighborhood}</Text>
        ) : null}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={styles.card} onPress={() => onVenuePress(item.venueId)} activeOpacity={0.7}>
      <View style={styles.cardHeader}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{item.user.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.userName}>{item.user.name}</Text>
          <Text style={styles.timeAgo}>{timeAgo(item.createdAt)}</Text>
        </View>
      </View>

      <View style={styles.venueRow}>
        <Text style={styles.venueName}>{item.venue.name}</Text>
        {item.oliveRating != null && <OliveRating rating={item.oliveRating} size={16} />}
      </View>

      <Text style={styles.ratingType}>
        {item.type === 'martini' ? `Martini: ${item.martiniName}` : 'Venue Overall'}
      </Text>

      {item.bestForTags && item.bestForTags.length > 0 && (
        <View style={styles.tagsRow}>
          {item.bestForTags.map((tag) => (
            <BestForBadge key={tag.id} name={tag.name} />
          ))}
        </View>
      )}

      {item.reviewText && (
        <View style={styles.reviewBubble}>
          <Text style={styles.review}>"{item.reviewText}"</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export function FeedScreen({ navigation }: any) {
  const { data: feed, isLoading, refetch } = useQuery({
    queryKey: ['feed'],
    queryFn: () => getFeed(),
  });

  const [suggesting, setSuggesting] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [suggestion, setSuggestion] = useState<SuggestResult | null>(null);
  const [showSuggestion, setShowSuggestion] = useState(false);
  const [savedWtt, setSavedWtt] = useState(false);

  const handleSuggest = useCallback(async (excludeId?: string) => {
    setSuggesting(true);
    setSavedWtt(false);
    setLoadingMsg(LOADING_MESSAGES[Math.floor(Math.random() * LOADING_MESSAGES.length)]);

    let lat: number | undefined;
    let lng: number | undefined;
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        lat = loc.coords.latitude;
        lng = loc.coords.longitude;
      }
    } catch {}

    try {
      const result = await getSuggestion({ exclude: excludeId, lat, lng });
      setSuggestion(result);
      setShowSuggestion(true);
    } catch {}
    setSuggesting(false);
  }, []);

  const handleVenuePress = (venueId: string) => {
    navigation.navigate('VenueDetail', { venueId });
  };

  const handleGetDirections = () => {
    if (!suggestion?.venue.latitude || !suggestion?.venue.longitude) return;
    const url = Platform.select({
      ios: `maps:0,0?q=${suggestion.venue.latitude},${suggestion.venue.longitude}`,
      default: `geo:${suggestion.venue.latitude},${suggestion.venue.longitude}`,
    });
    Linking.openURL(url);
  };

  const handleAddWantToTry = async () => {
    if (!suggestion) return;
    try {
      await addWantToTry(suggestion.venue.id);
      setSavedWtt(true);
    } catch {}
  };

  return (
    <StripedBackground>
      <View style={styles.container}>
        <View style={styles.headerContainer}>
          <View>
            <Text style={styles.headerTitle}>olove</Text>
            <Text style={styles.headerSubtitle}>~ martinis ~</Text>
          </View>
          <Ionicons name="ellipse" size={28} color={colors.olive} />
        </View>

        {/* Suggestion modal */}
        <Modal visible={showSuggestion} transparent animationType="fade">
          <View style={suggestStyles.overlay}>
            <View style={suggestStyles.modal}>
              {suggestion ? (
                <>
                  <Text style={suggestStyles.name}>{suggestion.venue.name}</Text>
                  <Text style={suggestStyles.neighborhood}>
                    {suggestion.venue.neighborhood}
                    {suggestion.distanceMiles != null ? ` · ${suggestion.distanceMiles} mi` : ''}
                  </Text>
                  {suggestion.avgRating != null && (
                    <View style={suggestStyles.ratingRow}>
                      <OliveRatingDisplay rating={suggestion.avgRating} size={20} />
                    </View>
                  )}
                  <View style={suggestStyles.reasons}>
                    {suggestion.reasons.map((r, i) => (
                      <Text key={i} style={suggestStyles.reason}>{r}</Text>
                    ))}
                  </View>
                  <View style={suggestStyles.buttons}>
                    <TouchableOpacity
                      style={suggestStyles.primaryBtn}
                      onPress={handleAddWantToTry}
                      disabled={savedWtt}
                    >
                      <Text style={suggestStyles.primaryBtnText}>
                        {savedWtt ? 'Saved!' : 'Add to Want to Try'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={suggestStyles.secondaryBtn} onPress={handleGetDirections}>
                      <Text style={suggestStyles.secondaryBtnText}>Get Directions</Text>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity onPress={() => handleSuggest(suggestion.venue.id)}>
                    <Text style={suggestStyles.suggestAnother}>Suggest another</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <Text style={suggestStyles.empty}>No suggestions available right now</Text>
              )}
              <TouchableOpacity onPress={() => setShowSuggestion(false)} style={suggestStyles.closeBtn}>
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <FlatList
          data={feed || []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <FeedCard item={item} onVenuePress={handleVenuePress} />
          )}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.olive} />
          }
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <TouchableOpacity
              style={suggestStyles.card}
              onPress={() => handleSuggest()}
              activeOpacity={0.8}
              disabled={suggesting}
            >
              {suggesting ? (
                <View style={suggestStyles.loadingRow}>
                  <ActivityIndicator color={colors.white} size="small" />
                  <Text style={suggestStyles.cardText}>{loadingMsg}</Text>
                </View>
              ) : (
                <Text style={suggestStyles.cardText}>Suggest a bar tonight</Text>
              )}
            </TouchableOpacity>
          }
          ListEmptyComponent={
            !isLoading ? (
              <View style={styles.empty}>
                <MaterialCommunityIcons name="glass-cocktail" size={56} color={colors.sage} />
                <Text style={styles.emptyText}>No ratings yet</Text>
                <Text style={styles.emptySubtext}>Be the first to rate a martini!</Text>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.screenPadding,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderBottomWidth: 2,
    borderBottomColor: colors.sage,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: fonts.headingItalic,
    color: colors.olive,
    letterSpacing: 3,
  },
  headerSubtitle: {
    fontSize: 13,
    fontFamily: fonts.headingItalic,
    color: colors.fern,
    letterSpacing: 3,
    marginTop: -2,
  },
  list: {
    padding: spacing.screenPadding,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    padding: spacing.cardPadding,
    marginBottom: spacing.cardGap,
    borderWidth: 2,
    borderColor: colors.border,
  },
  wantToTryCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 16,
    padding: spacing.cardPadding,
    marginBottom: spacing.cardGap,
    borderWidth: 2,
    borderColor: colors.sage,
    borderStyle: 'solid' as any,
  },
  wantToTryLabel: {
    fontSize: 12,
    fontFamily: fonts.bodySemiBold,
    color: colors.fern,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  wantToTryNeighborhood: {
    fontSize: 12,
    color: colors.textLight,
    fontFamily: fonts.body,
    marginTop: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.stripeGreen,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.sage,
  },
  avatarText: {
    fontSize: 15,
    fontFamily: fonts.bodySemiBold,
    color: colors.olive,
  },
  userName: {
    fontFamily: fonts.bodySemiBold,
    color: colors.textDark,
    fontSize: 14,
  },
  timeAgo: {
    color: colors.textMuted,
    fontSize: 11,
    fontFamily: fonts.body,
  },
  venueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  venueName: {
    fontSize: 18,
    fontFamily: fonts.headingRegular,
    color: colors.olive,
    flex: 1,
  },
  ratingType: {
    fontSize: 13,
    color: colors.fern,
    fontFamily: fonts.body,
    opacity: 0.6,
    marginBottom: 8,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 6,
  },
  reviewBubble: {
    backgroundColor: colors.stripeGreen,
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: colors.sage,
  },
  review: {
    fontSize: 14,
    color: colors.textMedium,
    fontFamily: fonts.body,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyIcon: {
    fontSize: 56,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 20,
    color: colors.textLight,
    fontFamily: fonts.heading,
  },
  emptySubtext: {
    fontSize: 13,
    color: colors.textMuted,
    fontFamily: fonts.body,
    marginTop: 4,
  },
});

const suggestStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.olive,
    borderRadius: 16,
    padding: 20,
    marginBottom: spacing.cardGap,
    alignItems: 'center',
  },
  cardText: {
    fontSize: 18,
    fontFamily: fonts.headingItalic,
    color: colors.white,
    letterSpacing: 0.5,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: colors.cream,
    borderRadius: 24,
    padding: 28,
    marginHorizontal: 24,
    width: '88%',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.sage,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
  },
  name: {
    fontSize: 28,
    fontFamily: fonts.headingItalic,
    color: colors.olive,
    textAlign: 'center',
    marginTop: 8,
  },
  neighborhood: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.textLight,
    marginTop: 4,
  },
  ratingRow: {
    marginTop: 12,
  },
  reasons: {
    marginTop: 16,
    alignSelf: 'stretch',
    gap: 6,
  },
  reason: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.fern,
    textAlign: 'center',
  },
  buttons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    alignSelf: 'stretch',
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: colors.olive,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: colors.white,
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
  },
  secondaryBtn: {
    flex: 1,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.olive,
  },
  secondaryBtnText: {
    color: colors.olive,
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
  },
  suggestAnother: {
    fontSize: 14,
    fontFamily: fonts.bodyMedium,
    color: colors.fern,
    marginTop: 16,
  },
  empty: {
    fontSize: 16,
    fontFamily: fonts.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
