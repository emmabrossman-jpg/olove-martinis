import React, { useState } from 'react';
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
import { Venue } from '../types';

export function RateScreen({ navigation }: any) {
  const queryClient = useQueryClient();

  // Form state
  const [ratingType, setRatingType] = useState<'martini' | 'venue'>('martini');
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [venueSearch, setVenueSearch] = useState('');
  const [showVenueSearch, setShowVenueSearch] = useState(true);
  const [martiniName, setMartiniName] = useState('');
  const [oliveRating, setOliveRating] = useState(0);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [reviewText, setReviewText] = useState('');

  // Adding a new venue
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['venues'] });
      queryClient.invalidateQueries({ queryKey: ['myRatings'] });
      Alert.alert('Rating submitted!', 'Your rating has been saved.');
      // Reset form
      setSelectedVenue(null);
      setShowVenueSearch(true);
      setVenueSearch('');
      setMartiniName('');
      setOliveRating(0);
      setSelectedTagIds([]);
      setReviewText('');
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
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.header}>New Rating</Text>

        {/* Venue Selection */}
        {showVenueSearch ? (
          <View>
            <Text style={styles.label}>Venue</Text>
            <TextInput
              style={styles.input}
              placeholder="Search for a venue..."
              placeholderTextColor="#999"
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
                    <Text style={styles.venueOptionNeighborhood}>{v.neighborhood}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            <TouchableOpacity style={styles.addVenueBtn} onPress={() => setAddingVenue(true)}>
              <Text style={styles.addVenueBtnText}>+ Add New Venue</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.selectedVenue}>
            <Text style={styles.selectedVenueName}>{selectedVenue?.name}</Text>
            <TouchableOpacity
              onPress={() => {
                setSelectedVenue(null);
                setShowVenueSearch(true);
              }}
            >
              <Text style={styles.changeText}>Change</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Add New Venue Modal */}
        {addingVenue && (
          <View style={styles.addVenueForm}>
            <Text style={styles.label}>New Venue</Text>
            <TextInput
              style={styles.input}
              placeholder="Venue name"
              placeholderTextColor="#999"
              value={newVenueName}
              onChangeText={setNewVenueName}
            />
            <TextInput
              style={styles.input}
              placeholder="Address"
              placeholderTextColor="#999"
              value={newVenueAddress}
              onChangeText={setNewVenueAddress}
            />
            <TextInput
              style={styles.input}
              placeholder="Neighborhood (e.g., West Village)"
              placeholderTextColor="#999"
              value={newVenueNeighborhood}
              onChangeText={setNewVenueNeighborhood}
            />
            <TextInput
              style={styles.input}
              placeholder="Resy URL (optional)"
              placeholderTextColor="#999"
              value={newVenueResyUrl}
              onChangeText={setNewVenueResyUrl}
              autoCapitalize="none"
            />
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

        {/* Rating Type Toggle */}
        <Text style={styles.label}>What are you rating?</Text>
        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[styles.toggleBtn, ratingType === 'martini' && styles.toggleBtnActive]}
            onPress={() => setRatingType('martini')}
          >
            <Text
              style={[styles.toggleText, ratingType === 'martini' && styles.toggleTextActive]}
            >
              A Specific Martini
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, ratingType === 'venue' && styles.toggleBtnActive]}
            onPress={() => setRatingType('venue')}
          >
            <Text style={[styles.toggleText, ratingType === 'venue' && styles.toggleTextActive]}>
              The Venue Overall
            </Text>
          </TouchableOpacity>
        </View>

        {/* Martini Name (if martini rating) */}
        {ratingType === 'martini' && (
          <>
            <Text style={styles.label}>Martini Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Classic Dry, Dirty w/ Blue Cheese"
              placeholderTextColor="#999"
              value={martiniName}
              onChangeText={setMartiniName}
            />
          </>
        )}

        {/* Olive Rating */}
        <Text style={styles.label}>Rating</Text>
        <View style={styles.ratingContainer}>
          <OliveRating rating={oliveRating} size={36} interactive onRate={setOliveRating} />
        </View>

        {/* Best For Tags (if venue rating) */}
        {ratingType === 'venue' && (
          <>
            <Text style={styles.label}>Best For</Text>
            <View style={styles.tagsContainer}>
              {(tags || []).map((tag) => (
                <TouchableOpacity
                  key={tag.id}
                  style={[
                    styles.tagChip,
                    selectedTagIds.includes(tag.id) && styles.tagChipActive,
                  ]}
                  onPress={() => toggleTag(tag.id)}
                >
                  <Text
                    style={[
                      styles.tagChipText,
                      selectedTagIds.includes(tag.id) && styles.tagChipTextActive,
                    ]}
                  >
                    {tag.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* Review */}
        <Text style={styles.label}>Review (optional)</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="How was it?"
          placeholderTextColor="#999"
          value={reviewText}
          onChangeText={setReviewText}
          multiline
          numberOfLines={3}
        />

        {/* Submit */}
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
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fafaf5',
  },
  scroll: {
    padding: 16,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2d5016',
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#555',
    marginBottom: 6,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#333',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  venueList: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    marginTop: 4,
  },
  venueOption: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  venueOptionName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  venueOptionNeighborhood: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  addVenueBtn: {
    marginTop: 8,
  },
  addVenueBtnText: {
    color: '#2d5016',
    fontWeight: '600',
    fontSize: 14,
  },
  addVenueForm: {
    backgroundColor: '#f5f5ef',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
  },
  addVenueActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  cancelText: {
    color: '#999',
    fontSize: 14,
  },
  smallButton: {
    backgroundColor: '#2d5016',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  smallButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  selectedVenue: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#e8f5e9',
    padding: 14,
    borderRadius: 12,
  },
  selectedVenueName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2d5016',
  },
  changeText: {
    color: '#2d5016',
    fontWeight: '500',
    fontSize: 14,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  toggleBtn: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  toggleBtnActive: {
    backgroundColor: '#2d5016',
    borderColor: '#2d5016',
  },
  toggleText: {
    fontSize: 14,
    color: '#555',
    fontWeight: '500',
  },
  toggleTextActive: {
    color: '#fff',
  },
  ratingContainer: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagChip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tagChipActive: {
    backgroundColor: '#2d5016',
    borderColor: '#2d5016',
  },
  tagChipText: {
    fontSize: 13,
    color: '#555',
  },
  tagChipTextActive: {
    color: '#fff',
  },
  submitBtn: {
    backgroundColor: '#2d5016',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
