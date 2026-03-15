import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getVenues,
  getBestForTags,
  createMartiniRating,
  createVenueRating,
  createVenue,
} from '../api/client';
import { OliveRating } from '../components/OliveRating';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StripedBackground } from '../components/StripedBackground';
import { Venue } from '../types';
import { colors, fonts } from '../theme';

interface CelebrationData {
  venueName: string;
  oliveRating: number;
}

function CelebrationOverlay({ data, onDismiss }: { data: CelebrationData; onDismiss: () => void }) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => onDismiss());
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <Animated.View style={[celebrationStyles.overlay, { opacity }]}>
      <View style={celebrationStyles.card}>
        <Text style={celebrationStyles.emoji}>🎉</Text>
        <Text style={celebrationStyles.title}>You finally tried it!</Text>
        <Text style={celebrationStyles.venueName}>{data.venueName}</Text>
        <View style={celebrationStyles.ratingRow}>
          <OliveRating rating={data.oliveRating} size={32} />
        </View>
      </View>
    </Animated.View>
  );
}

const celebrationStyles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  card: {
    backgroundColor: colors.cream,
    borderRadius: 24,
    padding: 36,
    alignItems: 'center',
    marginHorizontal: 32,
    borderWidth: 3,
    borderColor: colors.sage,
  },
  emoji: {
    fontSize: 56,
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontFamily: fonts.heading,
    color: colors.olive,
    textAlign: 'center',
    marginBottom: 8,
  },
  venueName: {
    fontSize: 18,
    fontFamily: fonts.headingRegular,
    color: colors.fern,
    textAlign: 'center',
    marginBottom: 16,
  },
  ratingRow: {
    alignItems: 'center',
  },
});

export function RateScreen({ navigation }: any) {
  const queryClient = useQueryClient();

  const [ratingType, setRatingType] = useState<'martini' | 'venue'>('martini');
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [venueSearch, setVenueSearch] = useState('');
  const [showVenueSearch, setShowVenueSearch] = useState(true);
  const [martiniName, setMartiniName] = useState('');
  const [oliveRating, setOliveRating] = useState(0);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [reviewText, setReviewText] = useState('');

  const [celebration, setCelebration] = useState<CelebrationData | null>(null);
  const [addingVenue, setAddingVenue] = useState(false);
  const [newVenueName, setNewVenueName] = useState('');
  const [newVenueAddress, setNewVenueAddress] = useState('');
  const [newVenueNeighborhood, setNewVenueNeighborhood] = useState('');
  const [newVenueResyUrl, setNewVenueResyUrl] = useState('');

  const { data: venues } = useQuery({
    queryKey: ['venues', venueSearch],
    queryFn: () => getVenues({ search: venueSearch }),
    enabled: showVenueSearch && venueSearch.length > 0,
  });

  const { data: tags } = useQuery({
    queryKey: ['bestForTags'],
    queryFn: getBestForTags,
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!selectedVenue) throw new Error('Select a venue');
      if (oliveRating === 0) throw new Error('Select a rating');

      if (ratingType === 'martini') {
        if (!martiniName.trim()) throw new Error('Enter the martini name');
        return createMartiniRating(selectedVenue.id, {
          martiniName: martiniName.trim(),
          oliveRating,
          reviewText: reviewText.trim() || undefined,
        });
      } else {
        return createVenueRating(selectedVenue.id, {
          oliveRating,
          bestForTagIds: selectedTagIds,
          reviewText: reviewText.trim() || undefined,
        });
      }
    },
    onSuccess: (result: any) => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['venues'] });
      queryClient.invalidateQueries({ queryKey: ['myRatings'] });
      queryClient.invalidateQueries({ queryKey: ['myWantToTry'] });

      const venueName = selectedVenue?.name || '';
      const rating = oliveRating;

      setSelectedVenue(null);
      setShowVenueSearch(true);
      setVenueSearch('');
      setMartiniName('');
      setOliveRating(0);
      setSelectedTagIds([]);
      setReviewText('');

      if (result.completedWantToTry) {
        setCelebration({ venueName, oliveRating: rating });
      } else {
        Alert.alert('Cheers!', 'Your rating has been saved.');
      }
    },
    onError: (err: any) => {
      Alert.alert('Error', err.message);
    },
  });

  const handleAddVenue = async () => {
    if (!newVenueName.trim()) {
      Alert.alert('Error', 'Enter a venue name');
      return;
    }
    try {
      const venue = await createVenue({
        name: newVenueName.trim(),
        address: newVenueAddress.trim(),
        neighborhood: newVenueNeighborhood.trim(),
        resyUrl: newVenueResyUrl.trim() || undefined,
      });
      setSelectedVenue(venue);
      setShowVenueSearch(false);
      setAddingVenue(false);
      setNewVenueName('');
      setNewVenueAddress('');
      setNewVenueNeighborhood('');
      setNewVenueResyUrl('');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const toggleTag = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  return (
    <StripedBackground>
      {celebration && (
        <CelebrationOverlay
          data={celebration}
          onDismiss={() => setCelebration(null)}
        />
      )}
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.header}>Rate a Martini</Text>

          {showVenueSearch ? (
            <View>
              <Text style={styles.label}>Where did you go?</Text>
              <TextInput
                style={styles.input}
                placeholder="Search for a venue..."
                placeholderTextColor={colors.textMuted}
                value={venueSearch}
                onChangeText={setVenueSearch}
              />
              {venues && venues.length > 0 && (
                <View style={styles.venueList}>
                  {venues.slice(0, 5).map((v) => (
                    <TouchableOpacity
                      key={v.id}
                      style={styles.venueOption}
                      onPress={() => {
                        setSelectedVenue(v);
                        setShowVenueSearch(false);
                        setVenueSearch('');
                      }}
                    >
                      <Text style={styles.venueOptionName}>{v.name}</Text>
                      <Text style={styles.venueOptionNeighborhood}><Ionicons name="location-sharp" size={12} color={colors.textLight} /> {v.neighborhood}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              <TouchableOpacity style={styles.addVenueBtn} onPress={() => setAddingVenue(true)}>
                <Text style={styles.addVenueBtnText}>+ Add a new spot</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.selectedVenue}>
              <Text style={styles.selectedVenueName}><Ionicons name="location-sharp" size={14} color={colors.olive} /> {selectedVenue?.name}</Text>
              <TouchableOpacity onPress={() => { setSelectedVenue(null); setShowVenueSearch(true); }}>
                <Text style={styles.changeText}>Change</Text>
              </TouchableOpacity>
            </View>
          )}

          {addingVenue && (
            <View style={styles.addVenueForm}>
              <Text style={styles.label}>Add a new spot</Text>
              <TextInput style={styles.input} placeholder="Venue name" placeholderTextColor={colors.textMuted} value={newVenueName} onChangeText={setNewVenueName} />
              <TextInput style={styles.input} placeholder="Address" placeholderTextColor={colors.textMuted} value={newVenueAddress} onChangeText={setNewVenueAddress} />
              <TextInput style={styles.input} placeholder="Neighborhood" placeholderTextColor={colors.textMuted} value={newVenueNeighborhood} onChangeText={setNewVenueNeighborhood} />
              <TextInput style={styles.input} placeholder="Resy URL (optional)" placeholderTextColor={colors.textMuted} value={newVenueResyUrl} onChangeText={setNewVenueResyUrl} autoCapitalize="none" />
              <View style={styles.addVenueActions}>
                <TouchableOpacity onPress={() => setAddingVenue(false)}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.smallButton} onPress={handleAddVenue}>
                  <Text style={styles.smallButtonText}>Add Venue</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <Text style={styles.label}>What are you rating?</Text>
          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[styles.toggleBtn, ratingType === 'martini' && styles.toggleBtnActive]}
              onPress={() => setRatingType('martini')}
            >
              <Text style={[styles.toggleText, ratingType === 'martini' && styles.toggleTextActive]}>
                A Martini
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, ratingType === 'venue' && styles.toggleBtnActive]}
              onPress={() => setRatingType('venue')}
            >
              <Text style={[styles.toggleText, ratingType === 'venue' && styles.toggleTextActive]}>
                The Venue
              </Text>
            </TouchableOpacity>
          </View>

          {ratingType === 'martini' && (
            <>
              <Text style={styles.label}>What's it called?</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Classic Dry, Dirty w/ Blue Cheese"
                placeholderTextColor={colors.textMuted}
                value={martiniName}
                onChangeText={setMartiniName}
              />
            </>
          )}

          <Text style={styles.label}>How many olives?</Text>
          <View style={styles.ratingContainer}>
            <OliveRating rating={oliveRating} size={40} interactive onRate={setOliveRating} />
          </View>

          {ratingType === 'venue' && (
            <>
              <Text style={styles.label}>Best for...</Text>
              <View style={styles.tagsContainer}>
                {(tags || []).map((tag) => (
                  <TouchableOpacity
                    key={tag.id}
                    style={[styles.tagChip, selectedTagIds.includes(tag.id) && styles.tagChipActive]}
                    onPress={() => toggleTag(tag.id)}
                  >
                    <Text style={[styles.tagChipText, selectedTagIds.includes(tag.id) && styles.tagChipTextActive]}>
                      {tag.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          <Text style={styles.label}>Any thoughts? (optional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="How was it?"
            placeholderTextColor={colors.textMuted}
            value={reviewText}
            onChangeText={setReviewText}
            multiline
            numberOfLines={3}
          />

          <TouchableOpacity
            style={[styles.submitBtn, submitMutation.isPending && styles.submitBtnDisabled]}
            onPress={() => submitMutation.mutate()}
            disabled={submitMutation.isPending}
          >
            <Text style={styles.submitBtnText}>
              {submitMutation.isPending ? 'Submitting...' : 'Submit Rating'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </StripedBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  header: {
    fontSize: 28,
    fontFamily: fonts.heading,
    color: colors.olive,
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontFamily: fonts.bodySemiBold,
    color: colors.fern,
    marginBottom: 6,
    marginTop: 16,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    fontFamily: fonts.body,
    color: colors.textDark,
    marginBottom: 8,
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  venueList: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    marginTop: 4,
  },
  venueOption: { padding: 12, borderBottomWidth: 1, borderBottomColor: colors.stripeGreen },
  venueOptionName: { fontSize: 15, fontFamily: fonts.bodySemiBold, color: colors.olive },
  venueOptionNeighborhood: { fontSize: 12, color: colors.textLight, fontFamily: fonts.body, marginTop: 2 },
  addVenueBtn: { marginTop: 8 },
  addVenueBtnText: { color: colors.fern, fontFamily: fonts.bodySemiBold, fontSize: 14 },
  addVenueForm: { backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: 16, padding: 16, marginTop: 8, borderWidth: 2, borderColor: colors.sage },
  addVenueActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  cancelText: { color: colors.textMuted, fontSize: 14, fontFamily: fonts.body },
  smallButton: { backgroundColor: colors.olive, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  smallButtonText: { color: colors.white, fontFamily: fonts.bodySemiBold, fontSize: 14 },
  selectedVenue: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.stripeGreen, padding: 14, borderRadius: 12, borderWidth: 2, borderColor: colors.sage },
  selectedVenueName: { fontSize: 16, fontFamily: fonts.bodySemiBold, color: colors.olive },
  changeText: { color: colors.fern, fontFamily: fonts.bodyMedium, fontSize: 14 },
  toggleRow: { flexDirection: 'row', gap: 10 },
  toggleBtn: { flex: 1, backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 2, borderColor: colors.border, borderRadius: 12, padding: 14, alignItems: 'center' },
  toggleBtnActive: { backgroundColor: colors.olive, borderColor: colors.olive },
  toggleText: { fontSize: 15, color: colors.textMedium, fontFamily: fonts.bodyMedium },
  toggleTextActive: { color: colors.white },
  ratingContainer: { alignItems: 'center', paddingVertical: 12, backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 16, marginTop: 4 },
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tagChip: { backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 2, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  tagChipActive: { backgroundColor: colors.fern, borderColor: colors.fern },
  tagChipText: { fontSize: 13, color: colors.textMedium, fontFamily: fonts.bodyMedium },
  tagChipTextActive: { color: colors.white },
  submitBtn: { backgroundColor: colors.olive, borderRadius: 14, padding: 18, alignItems: 'center', marginTop: 24 },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: colors.white, fontSize: 18, fontFamily: fonts.bodySemiBold },
});
