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
import { Ionicons } from '@expo/vector-icons';
import { StripedBackground } from '../components/StripedBackground';
import { Venue } from '../types';
import { colors, fonts, spacing } from '../theme';

// ── Chip selector ──

function ChipGroup({
  options,
  selected,
  onSelect,
}: {
  options: string[];
  selected: string | null;
  onSelect: (value: string | null) => void;
}) {
  return (
    <View style={chipStyles.row}>
      {options.map((opt) => {
        const active = selected === opt;
        return (
          <TouchableOpacity
            key={opt}
            style={[chipStyles.chip, active && chipStyles.chipActive]}
            onPress={() => onSelect(active ? null : opt)}
          >
            <Text style={[chipStyles.chipText, active && chipStyles.chipTextActive]}>
              {opt}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function MultiChipGroup({
  options,
  selected,
  onToggle,
}: {
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <View style={chipStyles.row}>
      {options.map((opt) => {
        const active = selected.includes(opt);
        return (
          <TouchableOpacity
            key={opt}
            style={[chipStyles.chip, active && chipStyles.chipActive]}
            onPress={() => onToggle(opt)}
          >
            <Text style={[chipStyles.chipText, active && chipStyles.chipTextActive]}>
              {opt}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const chipStyles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: spacing.chipHorizontal,
    paddingVertical: spacing.chipVertical,
  },
  chipActive: {
    backgroundColor: colors.olive,
    borderColor: colors.olive,
  },
  chipText: {
    fontSize: 14,
    color: colors.textMedium,
    fontFamily: fonts.bodyMedium,
  },
  chipTextActive: {
    color: colors.white,
  },
});

// ── Celebration overlay ──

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
    <Animated.View style={[celebStyles.overlay, { opacity }]}>
      <View style={celebStyles.card}>
        <Text style={celebStyles.emoji}>🎉</Text>
        <Text style={celebStyles.title}>You finally tried it!</Text>
        <Text style={celebStyles.venueName}>{data.venueName}</Text>
        <View style={celebStyles.ratingRow}>
          <OliveRating rating={data.oliveRating} size={32} />
        </View>
      </View>
    </Animated.View>
  );
}

const celebStyles = StyleSheet.create({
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
  emoji: { fontSize: 56, marginBottom: 12 },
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
  ratingRow: { alignItems: 'center' },
});

// ── Venue picker ──

function VenuePicker({
  selectedVenue,
  onSelect,
  onClear,
}: {
  selectedVenue: Venue | null;
  onSelect: (venue: Venue) => void;
  onClear: () => void;
}) {
  const [search, setSearch] = useState('');
  const [addingVenue, setAddingVenue] = useState(false);
  const [newVenueName, setNewVenueName] = useState('');
  const [newVenueNeighborhood, setNewVenueNeighborhood] = useState('');

  const { data: venues } = useQuery({
    queryKey: ['venues', search],
    queryFn: () => getVenues({ search }),
    enabled: search.length > 0 && !selectedVenue,
  });

  const handleAddVenue = async () => {
    if (!newVenueName.trim()) {
      Alert.alert('Error', 'Enter a venue name');
      return;
    }
    try {
      const venue = await createVenue({
        name: newVenueName.trim(),
        address: '',
        neighborhood: newVenueNeighborhood.trim(),
      });
      onSelect(venue);
      setAddingVenue(false);
      setNewVenueName('');
      setNewVenueNeighborhood('');
      setSearch('');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  if (selectedVenue) {
    return (
      <View style={pickerStyles.selected}>
        <Text style={pickerStyles.selectedName}>
          <Ionicons name="location-sharp" size={14} color={colors.olive} /> {selectedVenue.name}
        </Text>
        <TouchableOpacity onPress={() => { onClear(); setSearch(''); }}>
          <Text style={pickerStyles.changeText}>Change</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View>
      <TextInput
        style={pickerStyles.input}
        placeholder="Search for a venue..."
        placeholderTextColor={colors.textMuted}
        value={search}
        onChangeText={setSearch}
      />
      {venues && venues.length > 0 && (
        <View style={pickerStyles.list}>
          {venues.slice(0, 5).map((v) => (
            <TouchableOpacity
              key={v.id}
              style={pickerStyles.option}
              onPress={() => { onSelect(v); setSearch(''); }}
            >
              <Text style={pickerStyles.optionName}>{v.name}</Text>
              {v.neighborhood ? (
                <Text style={pickerStyles.optionNeighborhood}>
                  <Ionicons name="location-sharp" size={11} color={colors.textLight} /> {v.neighborhood}
                </Text>
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
      )}
      <TouchableOpacity style={{ marginTop: 8 }} onPress={() => setAddingVenue(!addingVenue)}>
        <Text style={pickerStyles.addText}>+ Add a new spot</Text>
      </TouchableOpacity>
      {addingVenue && (
        <View style={pickerStyles.addForm}>
          <TextInput style={pickerStyles.input} placeholder="Venue name" placeholderTextColor={colors.textMuted} value={newVenueName} onChangeText={setNewVenueName} />
          <TextInput style={pickerStyles.input} placeholder="Neighborhood" placeholderTextColor={colors.textMuted} value={newVenueNeighborhood} onChangeText={setNewVenueNeighborhood} />
          <View style={pickerStyles.addActions}>
            <TouchableOpacity onPress={() => setAddingVenue(false)}>
              <Text style={{ color: colors.textMuted, fontFamily: fonts.body }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={pickerStyles.addBtn} onPress={handleAddVenue}>
              <Text style={pickerStyles.addBtnText}>Add Venue</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const pickerStyles = StyleSheet.create({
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
  list: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    marginBottom: 4,
  },
  option: { padding: 12, borderBottomWidth: 1, borderBottomColor: colors.stripeGreen },
  optionName: { fontSize: 15, fontFamily: fonts.bodySemiBold, color: colors.olive },
  optionNeighborhood: { fontSize: 12, color: colors.textLight, fontFamily: fonts.body, marginTop: 2 },
  selected: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.stripeGreen,
    padding: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.sage,
  },
  selectedName: { fontSize: 16, fontFamily: fonts.bodySemiBold, color: colors.olive },
  changeText: { color: colors.fern, fontFamily: fonts.bodyMedium, fontSize: 14 },
  addText: { color: colors.fern, fontFamily: fonts.bodySemiBold, fontSize: 14 },
  addForm: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
    borderWidth: 2,
    borderColor: colors.sage,
  },
  addActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  addBtn: { backgroundColor: colors.olive, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  addBtnText: { color: colors.white, fontFamily: fonts.bodySemiBold, fontSize: 14 },
});

// ── Constants ──

const SPIRITS = ['Gin', 'Vodka', 'Other'];
const MARTINI_STYLES = ['Classic', 'Dirty', 'Twist', 'Funky'];
const STRENGTHS = ['Light', 'Perfect', 'Strong', 'Lethal'];
const VIBES = ['Classic & Classy', 'Date Night', 'Divey & Fun', 'Loud & Lively', 'Dance Dance Dance'];

// ── Main screen ──

export function RateScreen({ navigation, route }: any) {
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'martini' | 'venue'>('martini');
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [celebration, setCelebration] = useState<CelebrationData | null>(null);

  // Martini fields
  const [martiniName, setMartiniName] = useState('');
  const [spirit, setSpirit] = useState<string | null>(null);
  const [martiniStyle, setMartiniStyle] = useState<string | null>(null);
  const [strength, setStrength] = useState<string | null>(null);
  const [martiniRating, setMartiniRating] = useState(0);
  const [martiniThoughts, setMartiniThoughts] = useState('');

  // Venue fields
  const [venueRating, setVenueRating] = useState(0);
  const [selectedVibes, setSelectedVibes] = useState<string[]>([]);
  const [venueThoughts, setVenueThoughts] = useState('');

  const { data: tags } = useQuery({
    queryKey: ['bestForTags'],
    queryFn: getBestForTags,
  });

  // Map vibe names to tag IDs for submission
  const vibeToTagId = React.useMemo(() => {
    if (!tags) return {};
    const map: Record<string, string> = {};
    tags.forEach((t) => { map[t.name] = t.id; });
    return map;
  }, [tags]);

  const toggleVibe = (vibe: string) => {
    setSelectedVibes((prev) =>
      prev.includes(vibe) ? prev.filter((v) => v !== vibe) : [...prev, vibe]
    );
  };

  const resetMartiniForm = () => {
    setMartiniName('');
    setSpirit(null);
    setMartiniStyle(null);
    setStrength(null);
    setMartiniRating(0);
    setMartiniThoughts('');
  };

  const resetVenueForm = () => {
    setVenueRating(0);
    setSelectedVibes([]);
    setVenueThoughts('');
  };

  const submitMartini = useMutation({
    mutationFn: async () => {
      if (!selectedVenue) throw new Error('Select a venue');
      if (martiniRating === 0) throw new Error('Select a rating');
      return createMartiniRating(selectedVenue.id, {
        martiniName: martiniName.trim() || undefined,
        spirit: spirit || undefined,
        style: martiniStyle || undefined,
        strength: strength || undefined,
        oliveRating: martiniRating,
        reviewText: martiniThoughts.trim() || undefined,
      });
    },
    onSuccess: (result: any) => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['venues'] });
      queryClient.invalidateQueries({ queryKey: ['myRatings'] });
      queryClient.invalidateQueries({ queryKey: ['myWantToTry'] });

      const venueName = selectedVenue?.name || '';
      const rating = martiniRating;
      resetMartiniForm();
      setSelectedVenue(null);

      if (result.completedWantToTry) {
        setCelebration({ venueName, oliveRating: rating });
      } else {
        Alert.alert('Cheers!', 'Your rating has been saved.');
      }
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const submitVenue = useMutation({
    mutationFn: async () => {
      if (!selectedVenue) throw new Error('Select a venue');
      if (venueRating === 0) throw new Error('Select a rating');
      const bestForTagIds = selectedVibes
        .map((v) => vibeToTagId[v])
        .filter(Boolean);
      return createVenueRating(selectedVenue.id, {
        oliveRating: venueRating,
        bestForTagIds,
        reviewText: venueThoughts.trim() || undefined,
      });
    },
    onSuccess: (result: any) => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['venues'] });
      queryClient.invalidateQueries({ queryKey: ['myRatings'] });
      queryClient.invalidateQueries({ queryKey: ['myWantToTry'] });

      const venueName = selectedVenue?.name || '';
      const rating = venueRating;
      resetVenueForm();
      setSelectedVenue(null);

      if (result.completedWantToTry) {
        setCelebration({ venueName, oliveRating: rating });
      } else {
        Alert.alert('Cheers!', 'Your rating has been saved.');
      }
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  const isPending = submitMartini.isPending || submitVenue.isPending;

  return (
    <StripedBackground>
      {celebration && (
        <CelebrationOverlay data={celebration} onDismiss={() => setCelebration(null)} />
      )}
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Tab selector */}
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tab, tab === 'martini' && styles.tabActive]}
              onPress={() => setTab('martini')}
            >
              <Text style={[styles.tabText, tab === 'martini' && styles.tabTextActive]}>
                Rate a Martini
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, tab === 'venue' && styles.tabActive]}
              onPress={() => setTab('venue')}
            >
              <Text style={[styles.tabText, tab === 'venue' && styles.tabTextActive]}>
                Rate the Venue
              </Text>
            </TouchableOpacity>
          </View>

          {/* Venue picker — shared */}
          <Text style={styles.label}>Where did you go?</Text>
          <VenuePicker
            selectedVenue={selectedVenue}
            onSelect={setSelectedVenue}
            onClear={() => setSelectedVenue(null)}
          />

          {tab === 'martini' ? (
            <>
              <Text style={styles.label}>Martini name (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Classic Dry, Dirty w/ Blue Cheese"
                placeholderTextColor={colors.textMuted}
                value={martiniName}
                onChangeText={setMartiniName}
              />

              <Text style={styles.label}>Spirit</Text>
              <ChipGroup options={SPIRITS} selected={spirit} onSelect={setSpirit} />

              <Text style={styles.label}>Style</Text>
              <ChipGroup options={MARTINI_STYLES} selected={martiniStyle} onSelect={setMartiniStyle} />

              <Text style={styles.label}>Strength</Text>
              <ChipGroup options={STRENGTHS} selected={strength} onSelect={setStrength} />

              <Text style={styles.label}>How many olives?</Text>
              <View style={styles.ratingContainer}>
                <OliveRating rating={martiniRating} size={40} interactive onRate={setMartiniRating} />
              </View>

              <Text style={styles.label}>Thoughts (optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="How was it?"
                placeholderTextColor={colors.textMuted}
                value={martiniThoughts}
                onChangeText={setMartiniThoughts}
                multiline
                numberOfLines={3}
              />

              <TouchableOpacity
                style={[styles.submitBtn, isPending && styles.submitBtnDisabled]}
                onPress={() => submitMartini.mutate()}
                disabled={isPending}
              >
                <Text style={styles.submitBtnText}>
                  {submitMartini.isPending ? 'Submitting...' : 'Submit Rating'}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.label}>How many olives?</Text>
              <View style={styles.ratingContainer}>
                <OliveRating rating={venueRating} size={40} interactive onRate={setVenueRating} />
              </View>

              <Text style={styles.label}>Vibe</Text>
              <MultiChipGroup options={VIBES} selected={selectedVibes} onToggle={toggleVibe} />

              <Text style={styles.label}>Thoughts (optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="How was the spot?"
                placeholderTextColor={colors.textMuted}
                value={venueThoughts}
                onChangeText={setVenueThoughts}
                multiline
                numberOfLines={3}
              />

              <TouchableOpacity
                style={[styles.submitBtn, isPending && styles.submitBtnDisabled]}
                onPress={() => submitVenue.mutate()}
                disabled={isPending}
              >
                <Text style={styles.submitBtnText}>
                  {submitVenue.isPending ? 'Submitting...' : 'Submit Rating'}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </StripedBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: spacing.screenPadding, paddingTop: 60, paddingBottom: 40 },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 14,
    padding: 4,
    marginBottom: spacing.sectionGap,
    borderWidth: 2,
    borderColor: colors.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabActive: {
    backgroundColor: colors.olive,
  },
  tabText: {
    fontSize: 15,
    fontFamily: fonts.bodySemiBold,
    color: colors.textMedium,
  },
  tabTextActive: {
    color: colors.white,
  },
  label: {
    fontSize: 11,
    fontFamily: fonts.bodyMedium,
    color: colors.olive,
    marginBottom: 6,
    marginTop: spacing.sectionGap,
    letterSpacing: 1.5,
    textTransform: 'uppercase' as any,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.textDark,
    marginBottom: 8,
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  ratingContainer: {
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: 16,
    marginTop: 4,
  },
  submitBtn: {
    backgroundColor: colors.olive,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    marginTop: 24,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: colors.white, fontSize: 18, fontFamily: fonts.bodySemiBold },
});
