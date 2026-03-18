import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Linking,
  ActivityIndicator,
  Platform,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getVenue, getMyWantToTry, addWantToTry, removeWantToTry } from '../api/client';
import { OliveRating, OliveRatingDisplay } from '../components/OliveRating';
import { BestForBadge } from '../components/BestForBadge';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StripedBackground } from '../components/StripedBackground';
import { useAuth } from '../context/AuthContext';
import { colors, fonts, spacing } from '../theme';

export function VenueDetailScreen({ route }: any) {
  const { venueId } = route.params;
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: venue, isLoading } = useQuery({
    queryKey: ['venue', venueId],
    queryFn: () => getVenue(venueId),
  });

  const { data: wantToTryIds = [] } = useQuery({
    queryKey: ['myWantToTry'],
    queryFn: getMyWantToTry,
  });

  const isWanted = wantToTryIds.includes(venueId);

  // Find the current user's best rating for this venue
  const myBestRating = React.useMemo(() => {
    if (!venue || !user) return null;
    let best: number | null = null;

    (venue.martiniRatings || []).forEach((r) => {
      if (r.userId === user.id) {
        if (best === null || r.oliveRating > best) best = r.oliveRating;
      }
    });
    (venue.venueRatings || []).forEach((r) => {
      if (r.userId === user.id) {
        if (best === null || r.oliveRating > best) best = r.oliveRating;
      }
    });

    return best;
  }, [venue, user]);

  const hasRated = myBestRating !== null;

  const toggleWantToTry = useMutation({
    mutationFn: async () => {
      if (isWanted) {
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

  const handleBookResy = () => {
    if (venue?.resyUrl) {
      Linking.openURL(venue.resyUrl);
    }
  };

  if (isLoading || !venue) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.olive} />
      </View>
    );
  }

  // Determine bookmark state
  let bookmarkIcon: React.ReactNode;
  let bookmarkLabel: string;
  let bookmarkOnPress: (() => void) | undefined;

  if (hasRated) {
    bookmarkIcon = (
      <View style={styles.ratedBadge}>
        <OliveRating rating={myBestRating!} size={14} />
      </View>
    );
    bookmarkLabel = 'You rated this';
    bookmarkOnPress = undefined;
  } else if (isWanted) {
    bookmarkIcon = <Ionicons name="bookmark" size={24} color={colors.fern} />;
    bookmarkLabel = 'On your list';
    bookmarkOnPress = () => toggleWantToTry.mutate();
  } else {
    bookmarkIcon = <Ionicons name="bookmark-outline" size={24} color={colors.textMuted} />;
    bookmarkLabel = 'Want to try';
    bookmarkOnPress = () => toggleWantToTry.mutate();
  }

  return (
    <StripedBackground>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.nameRow}>
          <Text style={[styles.name, { flex: 1 }]}>{venue.name}</Text>
          <TouchableOpacity
            onPress={bookmarkOnPress}
            style={styles.wantToTryBtn}
            activeOpacity={bookmarkOnPress ? 0.7 : 1}
            disabled={!bookmarkOnPress}
          >
            {bookmarkIcon}
            <Text style={[
              styles.wantToTryBtnText,
              hasRated && { color: colors.olive },
            ]}>
              {bookmarkLabel}
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.neighborhood}><Ionicons name="location-sharp" size={14} color={colors.fern} /> {venue.neighborhood}</Text>
        {venue.address ? <Text style={styles.address}>{venue.address}</Text> : null}

        {venue.googleSummary ? (
          <Text style={styles.summary}>{venue.googleSummary}</Text>
        ) : venue.note ? (
          <Text style={styles.summary}>{venue.note}</Text>
        ) : null}

        <View style={styles.ratingsCard}>
          {venue.avgVenueRating != null || venue.avgMartiniRating != null ? (
            <>
              <View style={styles.ratingsRow}>
                {venue.avgVenueRating != null && (
                  <View style={styles.ratingBox}>
                    <Text style={styles.ratingLabel}>VENUE</Text>
                    <OliveRatingDisplay rating={venue.avgVenueRating} size={22} />
                  </View>
                )}
                {venue.avgMartiniRating != null && (
                  <View style={styles.ratingBox}>
                    <Text style={styles.ratingLabel}>MARTINIS</Text>
                    <OliveRatingDisplay rating={venue.avgMartiniRating} size={22} />
                  </View>
                )}
              </View>
              <Text style={styles.ratingCountText}>
                {venue.raterCount || 0} {(venue.raterCount || 0) === 1 ? 'person has' : 'people have'} rated this
              </Text>
            </>
          ) : (
            <Text style={styles.notRatedText}>Not rated yet</Text>
          )}
        </View>

        {venue.bestForTags && venue.bestForTags.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Best For</Text>
            <View style={styles.tagsRow}>
              {venue.bestForTags.map((tag: any) => (
                <BestForBadge key={tag.id} name={tag.name} />
              ))}
            </View>
          </View>
        )}

        {venue.hours && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Hours</Text>
            <View style={styles.hoursCard}>
              {venue.hours.split('\n').map((line, i) => {
                const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
                const isToday = line.toLowerCase().startsWith(today.toLowerCase());
                return (
                  <Text key={i} style={[styles.hoursLine, isToday && styles.hoursToday]}>
                    {line}
                  </Text>
                );
              })}
            </View>
          </View>
        )}

        {venue.latitude != null && venue.longitude != null && (
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => {
              const url = Platform.select({
                ios: `maps:0,0?q=${venue.latitude},${venue.longitude}`,
                default: `geo:${venue.latitude},${venue.longitude}?q=${venue.latitude},${venue.longitude}`,
              });
              Linking.openURL(url);
            }}
            style={styles.miniMapContainer}
          >
            <MapView
              style={styles.miniMap}
              initialRegion={{
                latitude: venue.latitude,
                longitude: venue.longitude,
                latitudeDelta: 0.005,
                longitudeDelta: 0.005,
              }}
              scrollEnabled={false}
              zoomEnabled={false}
              rotateEnabled={false}
              pitchEnabled={false}
              pointerEvents="none"
            >
              <Marker
                coordinate={{
                  latitude: venue.latitude,
                  longitude: venue.longitude,
                }}
                pinColor={colors.olive}
              />
            </MapView>
          </TouchableOpacity>
        )}

        {venue.resyUrl && (
          <TouchableOpacity style={styles.resyButton} onPress={handleBookResy} activeOpacity={0.8}>
            <Text style={styles.resyButtonText}>Book on Resy</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </StripedBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing.screenPadding,
    paddingTop: 60,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.cream,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  name: {
    fontSize: 32,
    fontFamily: fonts.headingItalic,
    color: colors.olive,
  },
  wantToTryBtn: {
    alignItems: 'center',
    paddingTop: 4,
    minWidth: 70,
  },
  wantToTryBtnText: {
    fontSize: 10,
    fontFamily: fonts.bodyMedium,
    color: colors.fern,
    marginTop: 2,
    textAlign: 'center',
  },
  ratedBadge: {
    paddingVertical: 2,
  },
  neighborhood: {
    fontSize: 14,
    color: colors.fern,
    fontFamily: fonts.body,
    marginTop: 4,
  },
  address: {
    fontSize: 13,
    color: colors.textLight,
    fontFamily: fonts.body,
    opacity: 0.6,
    marginTop: 2,
  },
  summary: {
    fontSize: 14,
    color: colors.textMedium,
    fontFamily: fonts.body,
    fontStyle: 'italic',
    marginTop: 10,
    lineHeight: 20,
  },
  miniMapContainer: {
    marginTop: 12,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.sage,
    overflow: 'hidden',
  },
  miniMap: {
    height: 150,
    borderRadius: 14,
  },
  ratingsCard: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 16,
    padding: spacing.cardPadding,
    marginTop: spacing.sectionGap,
    borderWidth: 2,
    borderColor: colors.sage,
  },
  ratingsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  ratingBox: {
    alignItems: 'center',
    gap: 6,
  },
  ratingLabel: {
    fontSize: 10,
    fontFamily: fonts.bodySemiBold,
    color: colors.textMuted,
    letterSpacing: 1.5,
  },
  ratingCountText: {
    fontSize: 12,
    fontFamily: fonts.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 10,
  },
  notRatedText: {
    fontSize: 15,
    fontFamily: fonts.bodyMedium,
    color: colors.textMuted,
    textAlign: 'center',
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: fonts.headingRegular,
    color: colors.olive,
    marginBottom: 10,
  },
  hoursCard: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 12,
    padding: 14,
    borderWidth: 2,
    borderColor: colors.border,
  },
  hoursLine: {
    fontSize: 13,
    fontFamily: fonts.body,
    color: colors.textLight,
    lineHeight: 22,
  },
  hoursToday: {
    fontFamily: fonts.bodySemiBold,
    color: colors.olive,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  resyButton: {
    backgroundColor: colors.resy,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  resyButtonText: {
    color: colors.white,
    fontSize: 17,
    fontFamily: fonts.bodySemiBold,
  },
});
